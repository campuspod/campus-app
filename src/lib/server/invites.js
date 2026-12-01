import "server-only";
import { createHash } from "node:crypto";

/** F30 one-time invites. Only the SHA-256 of the token is stored; claims are atomic. */
export const hashToken = (token) => createHash("sha256").update(token).digest("hex");
const col = (db) => db.collection("userInvites");

export class InviteError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const GONE = () => new InviteError(410, "invite_invalid", "This invite link is invalid, expired or already used. Ask for a new one.");

/** Name + email for a valid, unused, unexpired invite. */
export async function peekInvite(db, token, now = new Date()) {
  const inv = await col(db).findOne({ _id: hashToken(token), usedAt: null, expiresAt: { $gt: now } }, { projection: { email: 1, name: 1 } });
  if (!inv) throw GONE();
  return { email: inv.email, name: inv.name };
}

/** Claim it once. Refuses (and releases) when the email already has an account. */
export async function claimInvite(db, token, now = new Date()) {
  const inv = await col(db).findOneAndUpdate({ _id: hashToken(token), usedAt: null, expiresAt: { $gt: now } }, { $set: { usedAt: now } }, { returnDocument: "after" });
  if (!inv) throw GONE();
  if (await db.collection("user").findOne({ email: inv.email }, { projection: { _id: 1 } })) {
    throw new InviteError(409, "account_exists", "An account with this email already exists. Log in instead.");
  }
  return inv;
}

/** Let the link be retried after a failed account creation. */
export async function releaseInvite(db, token) {
  await col(db).updateOne({ _id: hashToken(token) }, { $set: { usedAt: null } });
}

/** After sign-up: verified email (proved by the link), student role. */
export async function finishInvite(db, inv) {
  await db.collection("user").updateOne({ email: inv.email }, { $set: { emailVerified: true, roles: [inv.role || "student"] } });
}
