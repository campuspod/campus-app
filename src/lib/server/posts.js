import "server-only";
import { ObjectId } from "mongodb";
import { withTransaction } from "./cms";
import { displayName, notify } from "./notifications";
import { deliveryUrl, POST_TRANSFORM } from "./cloudinary";

export class PostError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const err = (s, c, m) => new PostError(s, c, m);
const NOT_FOUND = () => err(404, "not_found", "This post isn't available.");
const isAdmin = (u) => Array.isArray(u?.roles) && u.roles.includes("admin");
const collegeOf = (u) => (u?.collegeId ? String(u.collegeId) : null);

function oid(id, notFound = NOT_FOUND) {
  if (!ObjectId.isValid(id)) throw notFound();
  return new ObjectId(id);
}

async function connectionIds(db, userId) {
  const docs = await db.collection("connections").find({ users: String(userId), status: "accepted" }, { projection: { users: 1 } }).toArray();
  return docs.map((d) => d.users.find((u) => u !== String(userId)));
}

/** Can this viewer see this (active) post? Admins see all; otherwise same college, own, or connected. */
export async function canSee(db, viewer, post) {
  if (!post || post.status !== "active") return false;
  if (isAdmin(viewer)) return true;
  const me = String(viewer.id);
  if (post.authorId === me) return true;
  if (post.collegeId && post.collegeId === collegeOf(viewer)) return true;
  const c = await db.collection("connections").findOne({ users: { $all: [me, post.authorId] }, status: "accepted" }, { projection: { _id: 1 } });
  return Boolean(c);
}

async function visiblePost(db, viewer, id) {
  const post = await db.collection("posts").findOne({ _id: oid(id) });
  if (!(await canSee(db, viewer, post))) throw NOT_FOUND();
  return post;
}

/**
 * @param {string | {kind:"text"|"code"|"achievement"|"poll"|"photo", text?:string, code?:object, achievement?:object, poll?:{options:string[]}}} input
 * A plain string is a text post (kept for older callers).
 */
export async function createPost(db, user, input) {
  const now = new Date();
  const post = typeof input === "string" ? { kind: "text", text: input } : input;
  const extra = {};
  if (post.kind === "code") extra.code = { language: post.code.language, source: post.code.source };
  if (post.kind === "achievement") extra.achievement = { title: post.achievement.title, link: post.achievement.link || "" };
  // Photo posts come only from /api/posts/photo, after a server-side upload (F18).
  if (post.kind === "photo") extra.photo = { cloud: post.photo.cloud, publicId: post.photo.publicId, version: post.photo.version, width: post.photo.width, height: post.photo.height, alt: post.photo.alt || "" };
  if (post.kind === "poll") extra.poll = { options: post.poll.options.map((text, i) => ({ id: `o${i}`, text, votes: 0 })), total: 0 };
  const { insertedId } = await db.collection("posts").insertOne({
    authorId: String(user.id),
    collegeId: collegeOf(user),
    kind: post.kind,
    text: post.text || "",
    ...extra,
    status: "active",
    likeCount: 0,
    commentCount: 0,
    reportCount: 0,
    createdAt: now,
  });
  return String(insertedId);
}

// ---------- reads ----------

function photoView(photo) {
  return { src: deliveryUrl(photo, POST_TRANSFORM), width: photo.width || null, height: photo.height || null, alt: photo.alt || "" };
}

async function authorsById(db, ids) {
  const unique = [...new Set(ids)];
  const oids = unique.filter((i) => ObjectId.isValid(i)).map((i) => new ObjectId(i));
  const [users, profiles] = await Promise.all([
    db.collection("user").find({ _id: { $in: oids } }, { projection: { name: 1, image: 1, roles: 1 } }).toArray(),
    db.collection("profiles").find({ _id: { $in: unique } }, { projection: { name: 1, program: 1, title: 1 } }).toArray(),
  ]);
  const p = new Map(profiles.map((x) => [x._id, x]));
  // F33: the Admin badge comes from the author's real role (server-side), never from the client.
  return new Map(
    users.map((u) => {
      const prof = p.get(String(u._id));
      const admin = Array.isArray(u.roles) && u.roles.includes("admin");
      return [String(u._id), { id: String(u._id), name: prof?.name || u.name || "Member", image: u.image || null, program: admin ? "" : prof?.program || "", admin, title: admin ? prof?.title || "Campus Pod team" : "" }];
    }),
  );
}

async function decorate(db, viewer, posts, { commentsPer = 2 } = {}) {
  if (!posts.length) return [];
  const ids = posts.map((p) => p._id);
  const pollIds = posts.filter((p) => p.kind === "poll").map((p) => p._id);
  const [likes, comments, votes] = await Promise.all([
    db.collection("postLikes").find({ postId: { $in: ids }, userId: String(viewer.id) }, { projection: { postId: 1 } }).toArray(),
    commentsPer
      ? db
          .collection("postComments")
          .aggregate([
            { $match: { postId: { $in: ids }, status: "active" } },
            { $sort: { createdAt: -1 } },
            { $group: { _id: "$postId", items: { $push: "$$ROOT" } } },
            { $project: { items: { $slice: ["$items", commentsPer] } } },
          ])
          .toArray()
      : [],
    pollIds.length ? db.collection("pollVotes").find({ postId: { $in: pollIds }, userId: String(viewer.id) }, { projection: { postId: 1, optionId: 1 } }).toArray() : [],
  ]);
  const myVote = new Map(votes.map((v) => [String(v.postId), v.optionId]));
  const liked = new Set(likes.map((l) => String(l.postId)));
  const commentsByPost = new Map(comments.map((c) => [String(c._id), c.items.reverse()]));
  const authors = await authorsById(db, [...posts.map((p) => p.authorId), ...comments.flatMap((c) => c.items.map((i) => i.authorId))]);
  const me = String(viewer.id);
  return posts.map((p) => ({
    id: String(p._id),
    kind: p.kind || "text",
    text: p.text,
    code: p.kind === "code" ? p.code : null,
    achievement: p.kind === "achievement" ? p.achievement : null,
    photo: p.kind === "photo" && p.photo ? photoView(p.photo) : null,
    poll: p.kind === "poll" ? { options: p.poll.options, total: p.poll.total, myVote: myVote.get(String(p._id)) || null } : null,
    createdAt: p.createdAt.toISOString(),
    author: authors.get(p.authorId) || { id: p.authorId, name: "Member", image: null, program: "" },
    likeCount: p.likeCount,
    commentCount: p.commentCount,
    liked: liked.has(String(p._id)),
    mine: p.authorId === me,
    comments: (commentsByPost.get(String(p._id)) || []).map((c) => commentView(c, authors, me, p.authorId)),
  }));
}

function commentView(c, authors, me, postAuthorId) {
  return {
    id: String(c._id),
    text: c.text,
    createdAt: c.createdAt.toISOString(),
    author: authors.get(c.authorId) || { id: c.authorId, name: "Member", image: null },
    canDelete: c.authorId === me || postAuthorId === me,
  };
}

/** Parse "<iso>_<id>" cursors. */
function parseCursor(before) {
  if (typeof before !== "string") return null;
  const [iso, id] = before.split("_");
  const at = new Date(iso);
  if (Number.isNaN(at.getTime()) || !ObjectId.isValid(id)) return null;
  return { at, id: new ObjectId(id) };
}

export async function feed(db, viewer, { before, limit = 15 } = {}) {
  const me = String(viewer.id);
  const peers = await connectionIds(db, me);
  const or = [{ authorId: { $in: [me, ...peers] } }];
  if (collegeOf(viewer)) or.push({ collegeId: collegeOf(viewer) });
  const filter = { status: "active", $or: or };
  const cursor = parseCursor(before);
  if (cursor) filter.$and = [{ $or: [{ createdAt: { $lt: cursor.at } }, { createdAt: cursor.at, _id: { $lt: cursor.id } }] }];
  const docs = await db.collection("posts").find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).toArray();
  const page = docs.slice(0, limit);
  const last = page[page.length - 1];
  return {
    posts: await decorate(db, viewer, page),
    next: docs.length > limit && last ? `${last.createdAt.toISOString()}_${last._id}` : null,
  };
}

export async function getPost(db, viewer, id) {
  if (!ObjectId.isValid(id)) return null;
  const post = await db.collection("posts").findOne({ _id: new ObjectId(id) });
  if (!(await canSee(db, viewer, post))) return null;
  const [view] = await decorate(db, viewer, [post], { commentsPer: 0 });
  const comments = await db.collection("postComments").find({ postId: post._id, status: "active" }).sort({ createdAt: 1 }).limit(500).toArray();
  const authors = await authorsById(db, comments.map((c) => c.authorId));
  view.comments = comments.map((c) => commentView(c, authors, String(viewer.id), post.authorId));
  return view;
}

// ---------- writes ----------

export async function toggleLike(db, viewer, id, like) {
  const post = await visiblePost(db, viewer, id);
  const userId = String(viewer.id);
  if (like) {
    try {
      await db.collection("postLikes").insertOne({ postId: post._id, userId, createdAt: new Date() });
      await db.collection("posts").updateOne({ _id: post._id }, { $inc: { likeCount: 1 } });
      await notify(db, { userId: post.authorId, category: "social", type: "post_like", actorId: userId, subject: await displayName(db, userId), text: "liked your post.", link: `/posts/${post._id}`, refId: String(post._id), dedupeKey: `like:${post._id}:${userId}` });
    } catch (e) {
      if (e?.code !== 11000) throw e; // already liked: no-op
    }
  } else {
    const res = await db.collection("postLikes").deleteOne({ postId: post._id, userId });
    if (res.deletedCount === 1) await db.collection("posts").updateOne({ _id: post._id, likeCount: { $gt: 0 } }, { $inc: { likeCount: -1 } });
  }
  const fresh = await db.collection("posts").findOne({ _id: post._id }, { projection: { likeCount: 1 } });
  return { liked: like, likeCount: fresh.likeCount };
}

/** One vote per member per poll; counts update atomically after the unique vote insert. */
export async function votePoll(db, viewer, id, optionId) {
  const post = await visiblePost(db, viewer, id);
  if (post.kind !== "poll") throw err(400, "not_a_poll", "This post isn't a poll.");
  if (!post.poll.options.some((o) => o.id === optionId)) throw err(400, "validation_failed", "Choose one of the poll options.");
  try {
    await db.collection("pollVotes").insertOne({ postId: post._id, userId: String(viewer.id), optionId, createdAt: new Date() });
  } catch (e) {
    if (e?.code === 11000) throw err(409, "already_voted", "You've already voted in this poll.");
    throw e;
  }
  await db.collection("posts").updateOne({ _id: post._id }, { $inc: { "poll.options.$[o].votes": 1, "poll.total": 1 } }, { arrayFilters: [{ "o.id": optionId }] });
  const fresh = await db.collection("posts").findOne({ _id: post._id }, { projection: { poll: 1 } });
  return { options: fresh.poll.options, total: fresh.poll.total, myVote: optionId };
}

export async function addComment(db, viewer, id, text) {
  const post = await visiblePost(db, viewer, id);
  const { insertedId } = await db.collection("postComments").insertOne({ postId: post._id, authorId: String(viewer.id), text, status: "active", createdAt: new Date() });
  await db.collection("posts").updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });
  await notify(db, { userId: post.authorId, category: "social", type: "post_comment", actorId: String(viewer.id), subject: await displayName(db, viewer.id), text: "commented on your post.", link: `/posts/${post._id}`, refId: String(post._id) });
  return String(insertedId);
}

export async function deleteComment(db, viewer, id, commentId) {
  const post = await visiblePost(db, viewer, id);
  const me = String(viewer.id);
  const filter = { _id: oid(commentId, () => err(404, "not_found", "Comment not found.")), postId: post._id, status: "active" };
  if (post.authorId !== me && !isAdmin(viewer)) filter.authorId = me;
  const res = await db.collection("postComments").updateOne(filter, { $set: { status: "deleted", deletedAt: new Date() } });
  if (res.modifiedCount !== 1) throw err(403, "forbidden", "You can only delete your own comments.");
  await db.collection("posts").updateOne({ _id: post._id, commentCount: { $gt: 0 } }, { $inc: { commentCount: -1 } });
}

export async function deletePost(db, viewer, id) {
  const res = await db.collection("posts").updateOne({ _id: oid(id), authorId: String(viewer.id), status: "active" }, { $set: { status: "deleted", deletedAt: new Date() } });
  if (res.modifiedCount !== 1) throw err(403, "forbidden", "You can only delete your own posts.");
}

export async function reportPost(db, viewer, id, reason, note) {
  const post = await visiblePost(db, viewer, id);
  if (post.authorId === String(viewer.id)) throw err(400, "own_post", "You can't report your own post.");
  try {
    await db.collection("postReports").insertOne({ postId: post._id, reporterId: String(viewer.id), reason, note: note || "", status: "open", createdAt: new Date() });
  } catch (e) {
    if (e?.code === 11000) throw err(409, "already_reported", "You've already reported this post. Moderators will review it.");
    throw e;
  }
  await db.collection("posts").updateOne({ _id: post._id }, { $inc: { reportCount: 1 } });
}

// ---------- moderation (admin) ----------

export async function reportQueue(db, limit = 50) {
  const groups = await db
    .collection("postReports")
    .aggregate([
      { $match: { status: "open" } },
      { $group: { _id: "$postId", count: { $sum: 1 }, reasons: { $addToSet: "$reason" }, notes: { $push: "$note" }, firstAt: { $min: "$createdAt" }, lastAt: { $max: "$createdAt" } } },
      { $sort: { count: -1, firstAt: 1 } },
      { $limit: limit },
    ])
    .toArray();
  const posts = await db.collection("posts").find({ _id: { $in: groups.map((g) => g._id) } }).toArray();
  const byId = new Map(posts.map((p) => [String(p._id), p]));
  const authors = await authorsById(db, posts.map((p) => p.authorId));
  return groups
    .filter((g) => byId.has(String(g._id)))
    .map((g) => {
      const p = byId.get(String(g._id));
      return {
        postId: String(g._id),
        text: p.text,
        status: p.status,
        author: authors.get(p.authorId) || { id: p.authorId, name: "Member" },
        count: g.count,
        reasons: g.reasons,
        notes: g.notes.filter(Boolean).slice(0, 5),
        lastAt: g.lastAt.toISOString(),
      };
    });
}

export async function moderate(client, db, admin, postId, action) {
  const _id = oid(postId);
  return withTransaction(client, async (session) => {
    const open = await db.collection("postReports").countDocuments({ postId: _id, status: "open" }, { session });
    if (!open) throw err(409, "no_reports", "There are no open reports for this post.");
    const now = new Date();
    await db.collection("postReports").updateMany(
      { postId: _id, status: "open" },
      { $set: { status: action === "remove" ? "actioned" : "dismissed", decidedAt: now, decidedBy: String(admin.id) } },
      { session },
    );
    if (action === "remove") {
      await db.collection("posts").updateOne({ _id, status: "active" }, { $set: { status: "removed", removedAt: now, removedBy: String(admin.id) } }, { session });
    }
    await db.collection("auditLog").insertOne(
      { at: now, actorId: String(admin.id), action: action === "remove" ? "post.remove" : "post.dismissReports", target: { type: "post", id: _id }, details: { reports: open } },
      { session },
    );
    return action;
  });
}

export async function openReportCount(db) {
  const ids = await db.collection("postReports").distinct("postId", { status: "open" });
  return ids.length;
}
