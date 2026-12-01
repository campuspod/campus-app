import "server-only";
import { ObjectId } from "mongodb";
import { DsaError, evaluate } from "./dsa";
import { judgeReady } from "./judge";

/**
 * Proctored attempts (F11 update 2026-11-23). Browser-reported events are stored as
 * review signals only. Ranked verdicts still come from the trusted judge via `evaluate`.
 */

const col = (db) => db.collection("dsaAttempts");
const err = (s, c, m) => new DsaError(s, c, m);
const GONE = () => err(404, "attempt_not_found", "This proctored attempt isn't available.");
const STALE_LOCK_MS = 60_000;
const EVENT_CAP = 500;

function oid(id, notFound = GONE) {
  if (typeof id !== "string" || !ObjectId.isValid(id)) throw notFound();
  return new ObjectId(id);
}

const event = (type, reason) => ({ type, ...(reason ? { reason } : {}), at: new Date() });
const pushEvent = (e) => ({ events: { $each: [e], $slice: -EVENT_CAP } });

export function attemptView(a) {
  if (!a) return null;
  return { id: String(a._id), status: a.status, language: a.language, startedAt: a.startedAt.toISOString(), result: a.result || null };
}

export async function openAttempt(db, userId, problemId) {
  if (!ObjectId.isValid(problemId)) return null;
  return attemptView(await col(db).findOne({ userId: String(userId), problemId: new ObjectId(problemId), open: true }));
}

/** Start (or return the already-open) attempt. Refuses without a configured judge. */
export async function startAttempt(db, userId, problemId, language, opts = {}) {
  userId = String(userId);
  const pid = oid(problemId, () => err(404, "not_found", "This problem isn't available."));
  const p = await db.collection("dsaProblems").findOne({ _id: pid, status: "published" }, { projection: { languages: 1 } });
  if (!p) throw err(404, "not_found", "This problem isn't available.");
  if (!p.languages.includes(language)) throw err(400, "validation_failed", "That language isn't allowed for this problem.");
  if (!(opts.ready ?? judgeReady())) {
    throw err(503, "service_unavailable", "Proctored attempts are ranked by the judge, which isn't configured yet.");
  }
  const now = new Date();
  try {
    const { insertedId } = await col(db).insertOne({
      problemId: pid,
      userId,
      language,
      status: "active",
      open: true,
      startedAt: now,
      events: [event("start")],
      counts: { pauses: 0, fullscreenExits: 0, hidden: 0 },
      submitting: false,
    });
    return { ...attemptView(await col(db).findOne({ _id: insertedId })), created: true };
  } catch (e) {
    if (e?.code !== 11000) throw e;
  }
  // Already open (double click, two tabs): hand back that attempt, unchanged.
  return { ...attemptView(await col(db).findOne({ userId, problemId: pid, open: true })), created: false };
}

const COUNT_FOR = { fullscreen_exit: "counts.fullscreenExits", hidden: "counts.hidden" };

/** pause | resume | cancel. Repeats in the same state are no-ops (no duplicate events). */
export async function attemptEvent(db, userId, problemId, attemptId, op, reason) {
  const _id = oid(attemptId);
  const owner = { _id, userId: String(userId), problemId: oid(problemId, GONE) };
  const transitions = {
    pause: { from: ["active"], to: "paused", inc: { "counts.pauses": 1, ...(COUNT_FOR[reason] ? { [COUNT_FOR[reason]]: 1 } : {}) } },
    resume: { from: ["paused"], to: "active" },
    cancel: { from: ["active", "paused"], to: "cancelled" },
  };
  const t = transitions[op];
  const update = { $set: { status: t.to, ...(op === "cancel" ? { endedAt: new Date(), submitting: false } : {}) }, $push: pushEvent(event(op, reason)) };
  if (t.inc) update.$inc = t.inc;
  if (op === "cancel") update.$unset = { open: "" };
  // Cancelling can't race an in-flight submit; pausing can (the judged result still lands).
  const filter = { ...owner, status: { $in: t.from }, ...(op === "cancel" ? { submitting: { $ne: true } } : {}) };
  const after = await col(db).findOneAndUpdate(filter, update, { returnDocument: "after" });
  if (after) return attemptView(after);
  const current = await col(db).findOne(owner);
  if (!current) throw GONE();
  if (current.status === t.to) return attemptView(current); // already there
  if (op === "cancel" && current.submitting) throw err(409, "submit_in_progress", "Your submission is being judged. Wait for the result.");
  if (op === "pause" && current.status === "paused") return attemptView(current);
  throw err(409, "attempt_ended", current.status === "submitted" ? "This attempt was already submitted." : "This attempt has ended.");
}

/**
 * Judge a proctored submission once. Same `submitKey` after a judged result → that result.
 * Judge failures leave the attempt active so the student can retry.
 */
export async function submitAttempt(db, userId, problemId, { attemptId, submitKey, language, code }, opts = {}) {
  userId = String(userId);
  const _id = oid(attemptId);
  const pid = oid(problemId, GONE);
  const owner = { _id, userId, problemId: pid };
  const current = await col(db).findOne(owner);
  if (!current) throw GONE();
  if (current.status === "submitted") {
    if (current.submitKey === submitKey && current.result) return { ...current.result, attempt: attemptView(current), replayed: true };
    throw err(409, "attempt_ended", "This attempt was already submitted.");
  }
  if (current.status === "cancelled") throw err(409, "attempt_ended", "This attempt was cancelled.");
  if (current.status === "paused") throw err(409, "attempt_paused", "Resume fullscreen before submitting.");

  const now = new Date();
  const locked = await col(db).findOneAndUpdate(
    { ...owner, status: "active", $or: [{ submitting: { $ne: true } }, { submitStartedAt: { $lt: new Date(now - STALE_LOCK_MS) } }] },
    { $set: { submitting: true, submitKey, submitStartedAt: now, language } },
    { returnDocument: "after" },
  );
  if (!locked) {
    const again = await col(db).findOne(owner);
    if (again?.status === "submitted" && again.submitKey === submitKey && again.result) return { ...again.result, attempt: attemptView(again), replayed: true };
    if (again?.status === "paused") throw err(409, "attempt_paused", "Resume fullscreen before submitting.");
    throw err(409, "submit_in_progress", "Your submission is already being judged.");
  }

  const release = (reason) =>
    col(db).updateOne({ ...owner, submitKey }, { $set: { submitting: false }, $push: pushEvent(event("submit_failed", reason)) });

  let result;
  try {
    result = await evaluate(db, userId, problemId, { kind: "submit", language, code }, { ...opts, extra: { attemptId: _id, proctored: true } });
  } catch (e) {
    await release(e?.code || "error");
    throw e;
  }
  if (result.verdict === "judge_error") {
    await release("judge_error");
    const a = await col(db).findOne(owner);
    return { ...result, attempt: attemptView(a) };
  }
  const done = await col(db).findOneAndUpdate(
    { ...owner, submitKey },
    {
      $set: { status: "submitted", submitting: false, endedAt: new Date(), submissionId: new ObjectId(result.id), result },
      $unset: { open: "" },
      $push: pushEvent(event("submit")),
    },
    { returnDocument: "after" },
  );
  return { ...result, attempt: attemptView(done) };
}
