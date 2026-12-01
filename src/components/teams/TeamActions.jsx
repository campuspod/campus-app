"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { TEAM_LIMITS as TL } from "@/lib/shared/team-options";
import { formatDateTime } from "@/lib/shared/format";
import { FormAlert } from "@/components/auth/fields";
import { Avatar } from "@/components/app/Avatar";
import styles from "./teams.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

function useTeamAction(teamId) {
  const router = useRouter();
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  async function run(body, key = body.action) {
    setBusy(key);
    setAlert(null);
    const res = await postJson(`/api/teams/${teamId}`, body);
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      if (res.status === 409) router.refresh();
      return null;
    }
    if (res.data?.next) router.push(res.data.next);
    router.refresh();
    return res.data;
  }
  return { busy, alert, setAlert, run };
}

/** Request-to-join form for one role (S11 "Request to join"). */
export function JoinRequest({ teamId, role, myRequest, canRequest, blockedReason }) {
  const uid = useId();
  const { busy, alert, run } = useTeamAction(teamId);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  if (myRequest) {
    return myRequest.roleTitle === role.title ? (
      <div className={styles.joinState}>
        <p>Your request for this role is waiting for the team lead.</p>
        <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => run({ action: "withdraw" })}>
          {busy ? "Withdrawing…" : "Withdraw request"}
        </button>
        <FormAlert alert={alert} />
      </div>
    ) : null;
  }
  if (!canRequest || role.openings < 1) {
    return blockedReason ? <p className={styles.muted}>{role.openings < 1 ? "This role has been filled." : blockedReason}</p> : null;
  }
  if (!open) {
    return (
      <button type="button" className={`btn btn-primary btn-block ${styles.joinBtn}`} onClick={() => setOpen(true)}>
        Request to join
      </button>
    );
  }
  return (
    <form
      className={styles.joinForm}
      onSubmit={(e) => {
        e.preventDefault();
        run({ action: "request", roleId: role.id, message: message.trim() });
      }}
    >
      <div className="field">
        <label className="label" htmlFor={`${uid}-msg`}>
          Message to the team lead (optional)
        </label>
        <textarea id={`${uid}-msg`} className="input" rows={3} maxLength={TL.message[1]} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Why you're a good fit for this role" />
      </div>
      <FormAlert alert={alert} />
      <div className={styles.inlineActions}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={Boolean(busy)}>
          {busy ? "Sending…" : `Request ${role.title}`}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)} disabled={Boolean(busy)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** Lead-only: pending requests. */
export function PendingRequests({ teamId, pending }) {
  const { busy, alert, run } = useTeamAction(teamId);
  if (!pending.length) return <p className={styles.muted}>No pending requests.</p>;
  return (
    <>
      <FormAlert alert={alert} />
      <ul className={styles.requestList}>
        {pending.map((r) => (
          <li key={r.id} className={styles.requestRow}>
            <Avatar name={r.person.name} image={r.person.image} size={44} />
            <div className={styles.requestText}>
              <Link href={`/profile/${r.person.id}`} className={styles.personLink}>
                {r.person.name}
              </Link>
              <p className={styles.muted}>
                {r.roleTitle} · {formatDateTime(r.createdAt)}
              </p>
              {r.message ? <p className={styles.requestMsg}>{r.message}</p> : null}
            </div>
            <div className={styles.inlineActions}>
              <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={() => run({ action: "accept", requestId: r.id }, `a${r.id}`)}>
                {busy === `a${r.id}` ? "Accepting…" : "Accept"}
              </button>
              <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => run({ action: "decline", requestId: r.id }, `d${r.id}`)}>
                Decline
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function RemoveMember({ teamId, member }) {
  const { busy, alert, run } = useTeamAction(teamId);
  return (
    <>
      <button
        type="button"
        className={styles.textBtn}
        disabled={Boolean(busy)}
        onClick={async () => {
          if (await confirmDialog({ title: "Remove from team?", message: `Remove ${member.name} from the team? They lose access to the team chat.`, confirmLabel: "Remove", tone: "danger" })) run({ action: "remove", userId: member.id });
        }}
      >
        Remove
      </button>
      <FormAlert alert={alert} />
    </>
  );
}

/** Lead: edit / close / reopen. Member: leave. */
export function TeamControls({ teamId, isLead, isMember, status }) {
  const { busy, alert, run } = useTeamAction(teamId);
  if (!isLead && !isMember) return null;
  return (
    <div className={styles.controls}>
      <div className={styles.inlineActions}>
        {isLead ? (
          <>
            {status !== "closed" ? (
              <Link href={`/teams/${teamId}/edit`} className="btn btn-outline btn-sm">
                Edit team
              </Link>
            ) : null}
            {status !== "closed" ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={Boolean(busy)}
                onClick={async () => {
                  if (await confirmDialog({ title: "Close this team?", message: "It leaves Discover and pending requests are declined.", confirmLabel: "Close team", tone: "danger" })) run({ action: "close" });
                }}
              >
                Close team
              </button>
            ) : (
              <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => run({ action: "reopen" })}>
                Reopen team
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={Boolean(busy)}
            onClick={async () => {
              if (await confirmDialog({ title: "Leave this team?", message: "You'll lose access to the team chat.", confirmLabel: "Leave team", tone: "danger" })) run({ action: "leave" });
            }}
          >
            Leave team
          </button>
        )}
      </div>
      <FormAlert alert={alert} />
    </div>
  );
}

/** My requests tab: withdraw a pending request. */
export function WithdrawButton({ teamId }) {
  const { busy, alert, run } = useTeamAction(teamId);
  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => run({ action: "withdraw" })}>
        {busy ? "Withdrawing…" : "Withdraw"}
      </button>
      <FormAlert alert={alert} />
    </>
  );
}
