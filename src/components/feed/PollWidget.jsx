"use client";

import { useState } from "react";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import styles from "./feed.module.scss";

/** Vote once; results (percentages) show after voting or for the author. */
export function PollWidget({ postId, poll: initial, mine }) {
  const [poll, setPoll] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const showResults = Boolean(poll.myVote) || mine;

  async function vote(optionId) {
    setBusy(true);
    setAlert(null);
    const res = await postJson(`/api/posts/${postId}`, { action: "vote", optionId });
    setBusy(false);
    if (res.ok) setPoll(res.data);
    else setAlert({ tone: res.tone, message: res.message });
  }

  return (
    <div className={styles.poll}>
      {showResults ? (
        <ul className={styles.pollResults}>
          {poll.options.map((o) => {
            const pct = poll.total ? Math.round((o.votes / poll.total) * 100) : 0;
            return (
              <li key={o.id} data-mine={poll.myVote === o.id || undefined}>
                <span className={styles.pollBar} style={{ width: `${pct}%` }} aria-hidden="true" />
                <span className={styles.pollText}>
                  {o.text}
                  {poll.myVote === o.id ? <span className={styles.youVoted}> · your vote</span> : null}
                </span>
                <strong>{pct}%</strong>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={styles.pollOptions} role="group" aria-label="Poll options">
          {poll.options.map((o) => (
            <button key={o.id} type="button" className={styles.pollOption} onClick={() => vote(o.id)} disabled={busy}>
              {o.text}
            </button>
          ))}
        </div>
      )}
      <p className={styles.muted}>
        {poll.total} {poll.total === 1 ? "vote" : "votes"}
        {!showResults ? " · vote to see results" : ""}
      </p>
      <FormAlert alert={alert} />
    </div>
  );
}
