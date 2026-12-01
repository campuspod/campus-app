"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { HACKATHON_LIMITS as HL, HACKATHON_MODES, totalMax } from "@/lib/shared/hackathon-options";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./organizer.module.scss";

const BLANK = {
  title: "",
  summary: "",
  description: "",
  location: "",
  mode: "on_campus",
  teamSize: { min: "1", max: "4" },
  registrationClosesAt: "",
  startsAt: "",
  endsAt: "",
  criteria: [{ name: "", max: "10" }],
  rounds: [{ name: "", brief: "", dueAt: "" }],
};

function toLocal(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const toIso = (local) => (local && !Number.isNaN(new Date(local).getTime()) ? new Date(local).toISOString() : "");

function fromServer(values) {
  return {
    ...values,
    registrationClosesAt: toLocal(values.registrationClosesAt),
    startsAt: toLocal(values.startsAt),
    endsAt: toLocal(values.endsAt),
    rounds: values.rounds.map((r) => ({ ...r, dueAt: toLocal(r.dueAt) })),
  };
}

function validate(v) {
  const e = {};
  const len = (s) => String(s || "").trim().length;
  if (len(v.title) < HL.title[0]) e.title = "Add a title.";
  if (len(v.summary) < HL.summary[0]) e.summary = `Summarise it in at least ${HL.summary[0]} characters.`;
  if (len(v.location) < HL.location[0]) e.location = "Add the location (or “Online”).";
  const min = Number(v.teamSize.min);
  const max = Number(v.teamSize.max);
  if (!(min >= 1 && max >= min && max <= HL.teamSize[1])) e["teamSize.max"] = `Use 1–${HL.teamSize[1]} with max ≥ min.`;
  for (const k of ["registrationClosesAt", "startsAt", "endsAt"]) if (!toIso(v[k])) e[k] = "Pick a date and time.";
  if (!e.registrationClosesAt && !e.startsAt && toIso(v.registrationClosesAt) > toIso(v.startsAt)) e.registrationClosesAt = "Registration must close by the start.";
  if (!e.startsAt && !e.endsAt && toIso(v.endsAt) <= toIso(v.startsAt)) e.endsAt = "End must be after the start.";
  v.criteria.forEach((c, i) => {
    if (len(c.name) < HL.criterionName[0]) e[`criteria.${i}.name`] = "Name it.";
    const n = Number(c.max);
    if (!(Number.isInteger(n) && n >= 1 && n <= HL.criterionMax[1])) e[`criteria.${i}.max`] = `1–${HL.criterionMax[1]}.`;
  });
  v.rounds.forEach((r, i) => {
    if (len(r.name) < HL.roundName[0]) e[`rounds.${i}.name`] = "Name it.";
    if (!toIso(r.dueAt)) e[`rounds.${i}.dueAt`] = "Pick a due date.";
  });
  return e;
}

export function HackathonForm({ initial, hackathonId, version, locked = false }) {
  const router = useRouter();
  const uid = useId();
  const [v, setV] = useState(() => (initial ? fromServer(initial) : BLANK));
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  const setIn = (list, i, k, val) => setV((s) => ({ ...s, [list]: s[list].map((x, j) => (j === i ? { ...x, [k]: val } : x)) }));
  const id = (k) => `${uid}-${k}`;
  const errAttrs = (k) => (errors[k] ? { "aria-invalid": "true", "aria-describedby": `${id(k)}-err` } : {});
  const errText = (k) =>
    errors[k] ? (
      <p id={`${id(k)}-err`} className="field-error">
        {errors[k]}
      </p>
    ) : null;

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    const found = validate(v);
    setErrors(found);
    if (Object.keys(found).length) {
      setAlert({ tone: "error", message: "Check the highlighted fields." });
      return;
    }
    const values = {
      ...v,
      teamSize: { min: Number(v.teamSize.min), max: Number(v.teamSize.max) },
      registrationClosesAt: toIso(v.registrationClosesAt),
      startsAt: toIso(v.startsAt),
      endsAt: toIso(v.endsAt),
      criteria: v.criteria.map((c) => ({ ...c, max: Number(c.max) })),
      rounds: v.rounds.map((r) => ({ ...r, dueAt: toIso(r.dueAt) })),
    };
    setBusy(true);
    const res = hackathonId
      ? await postJson(`/api/organizer/hackathons/${hackathonId}`, { action: "update", version, values })
      : await postJson("/api/organizer/hackathons", { values });
    if (res.ok) {
      router.push(res.data.next);
      router.refresh();
      return;
    }
    setBusy(false);
    if (res.fields) setErrors(Object.fromEntries(Object.entries(res.fields).map(([k, m]) => [k.replace(/^values\./, ""), m])));
    setAlert({ tone: res.tone, message: res.message });
  }

  const field = (k, label, input) => (
    <div className="field">
      <label className="label" htmlFor={id(k)}>
        {label}
      </label>
      {input}
      {errText(k)}
    </div>
  );

  return (
    <form className={styles.formCard} onSubmit={submit} noValidate>
      <div className={styles.grid2}>
        {field("title", "Title", <input id={id("title")} className="input" value={v.title} onChange={set("title")} maxLength={HL.title[1]} {...errAttrs("title")} />)}
        {field("location", "Location", <input id={id("location")} className="input" value={v.location} onChange={set("location")} maxLength={HL.location[1]} placeholder="Venue, city — or Online" {...errAttrs("location")} />)}
        <div className={styles.full}>
          {field("summary", "Summary", <textarea id={id("summary")} className="input" rows={2} value={v.summary} onChange={set("summary")} maxLength={HL.summary[1]} {...errAttrs("summary")} />)}
        </div>
        <div className={styles.full}>
          {field("description", "Full brief (optional)", <textarea id={id("description")} className="input" rows={5} value={v.description} onChange={set("description")} maxLength={HL.description[1]} />)}
        </div>
        {field(
          "mode",
          "Mode",
          <select id={id("mode")} className="input" value={v.mode} onChange={set("mode")}>
            {HACKATHON_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>,
        )}
        <fieldset className={styles.pair}>
          <legend className="label">Team size</legend>
          <label className="visually-hidden" htmlFor={id("min")}>Minimum members</label>
          <input id={id("min")} className="input" type="number" min={1} max={HL.teamSize[1]} value={v.teamSize.min} onChange={(e) => setV((s) => ({ ...s, teamSize: { ...s.teamSize, min: e.target.value } }))} disabled={locked} />
          <span aria-hidden="true">to</span>
          <label className="visually-hidden" htmlFor={id("teamSize.max")}>Maximum members</label>
          <input id={id("teamSize.max")} className="input" type="number" min={1} max={HL.teamSize[1]} value={v.teamSize.max} onChange={(e) => setV((s) => ({ ...s, teamSize: { ...s.teamSize, max: e.target.value } }))} disabled={locked} {...errAttrs("teamSize.max")} />
          {errText("teamSize.max")}
        </fieldset>
        {field("registrationClosesAt", "Registration closes", <input id={id("registrationClosesAt")} type="datetime-local" className="input" value={v.registrationClosesAt} onChange={set("registrationClosesAt")} {...errAttrs("registrationClosesAt")} />)}
        {field("startsAt", "Starts", <input id={id("startsAt")} type="datetime-local" className="input" value={v.startsAt} onChange={set("startsAt")} {...errAttrs("startsAt")} />)}
        {field("endsAt", "Ends", <input id={id("endsAt")} type="datetime-local" className="input" value={v.endsAt} onChange={set("endsAt")} {...errAttrs("endsAt")} />)}
      </div>

      <section className={styles.block} aria-labelledby={id("crit")}>
        <h2 id={id("crit")} className={styles.blockTitle}>
          Scoring criteria <span className={styles.muted}>· total {totalMax(v.criteria.map((c) => ({ max: Number(c.max) || 0 })))} points</span>
        </h2>
        {locked ? <p className={styles.muted}>Criteria weights are locked after publishing. You can still rename them.</p> : null}
        {v.criteria.map((c, i) => (
          <div key={i} className={styles.row}>
            <div className="field">
              <label className="label" htmlFor={id(`c${i}`)}>Criterion</label>
              <input id={id(`c${i}`)} className="input" value={c.name} maxLength={HL.criterionName[1]} onChange={(e) => setIn("criteria", i, "name", e.target.value)} placeholder="e.g. Innovation" {...errAttrs(`criteria.${i}.name`)} />
              {errText(`criteria.${i}.name`)}
            </div>
            <div className="field">
              <label className="label" htmlFor={id(`criteria.${i}.max`)}>Max points</label>
              <input id={id(`criteria.${i}.max`)} className="input" type="number" min={1} max={HL.criterionMax[1]} value={c.max} onChange={(e) => setIn("criteria", i, "max", e.target.value)} disabled={locked} {...errAttrs(`criteria.${i}.max`)} />
              {errText(`criteria.${i}.max`)}
            </div>
            {!locked ? (
              <button type="button" className={styles.iconBtn} onClick={() => setV((s) => ({ ...s, criteria: s.criteria.filter((_, j) => j !== i) }))} disabled={v.criteria.length <= 1} aria-label={`Remove criterion ${i + 1}`}>
                <Icon name="trash" size={20} />
              </button>
            ) : null}
          </div>
        ))}
        {!locked ? (
          <button type="button" className={styles.addBtn} onClick={() => setV((s) => ({ ...s, criteria: [...s.criteria, { name: "", max: "10" }] }))} disabled={v.criteria.length >= HL.criteria[1]}>
            <Icon name="plus" size={18} /> Add criterion
          </button>
        ) : null}
      </section>

      <section className={styles.block} aria-labelledby={id("rounds")}>
        <h2 id={id("rounds")} className={styles.blockTitle}>
          Rounds
        </h2>
        {locked ? <p className={styles.muted}>Rounds can't be added or removed after publishing. Due dates can change until a round opens.</p> : null}
        {v.rounds.map((r, i) => (
          <div key={i} className={styles.roundRow}>
            <span className={styles.roundNo}>{i + 1}</span>
            <div className="field">
              <label className="label" htmlFor={id(`r${i}n`)}>Round name</label>
              <input id={id(`r${i}n`)} className="input" value={r.name} maxLength={HL.roundName[1]} onChange={(e) => setIn("rounds", i, "name", e.target.value)} placeholder="e.g. Prototype" {...errAttrs(`rounds.${i}.name`)} />
              {errText(`rounds.${i}.name`)}
            </div>
            <div className="field">
              <label className="label" htmlFor={id(`rounds.${i}.dueAt`)}>Due</label>
              <input id={id(`rounds.${i}.dueAt`)} type="datetime-local" className="input" value={r.dueAt} onChange={(e) => setIn("rounds", i, "dueAt", e.target.value)} {...errAttrs(`rounds.${i}.dueAt`)} />
              {errText(`rounds.${i}.dueAt`)}
            </div>
            {!locked ? (
              <button type="button" className={styles.iconBtn} onClick={() => setV((s) => ({ ...s, rounds: s.rounds.filter((_, j) => j !== i) }))} disabled={v.rounds.length <= 1} aria-label={`Remove round ${i + 1}`}>
                <Icon name="trash" size={20} />
              </button>
            ) : null}
            <div className={`field ${styles.roundBrief}`}>
              <label className="label" htmlFor={id(`r${i}b`)}>What teams should submit (optional)</label>
              <input id={id(`r${i}b`)} className="input" value={r.brief} maxLength={HL.roundBrief[1]} onChange={(e) => setIn("rounds", i, "brief", e.target.value)} />
            </div>
          </div>
        ))}
        {!locked ? (
          <button type="button" className={styles.addBtn} onClick={() => setV((s) => ({ ...s, rounds: [...s.rounds, { name: "", brief: "", dueAt: "" }] }))} disabled={v.rounds.length >= HL.rounds[1]}>
            <Icon name="plus" size={18} /> Add round
          </button>
        ) : null}
      </section>

      <FormAlert alert={alert} />
      <div className={styles.actions}>
        <Link href={hackathonId ? `/organizer/${hackathonId}` : "/organizer"} className="btn btn-outline">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : hackathonId ? "Save changes" : "Create draft"}
        </button>
      </div>
    </form>
  );
}
