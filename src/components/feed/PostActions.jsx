"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./feed.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

const REASONS = [
  ["spam", "Spam"],
  ["harassment", "Harassment or bullying"],
  ["plagiarism", "Plagiarism"],
  ["misinformation", "Misinformation"],
  ["inappropriate", "Inappropriate content"],
  ["other", "Something else"],
];

function usePostAction(postId) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  async function run(body, { refresh = true, success } = {}) {
    setBusy(true);
    setAlert(null);
    const res = await postJson(`/api/posts/${postId}`, body);
    setBusy(false);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return null;
    }
    if (success) setAlert({ tone: "info", message: success });
    if (refresh) router.refresh();
    return res.data;
  }
  return { busy, alert, setAlert, run };
}

/** ⋯ menu: delete (own) or report (others). */
export function PostMenu({ postId, mine, afterDelete }) {
  const router = useRouter();
  const uid = useId();
  const ref = useRef(null);
  const { busy, alert, run } = usePostAction(postId);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("spam");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const close = (e) => {
      if (ref.current?.open && !ref.current.contains(e.target)) ref.current.open = false;
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  return (
    <div className={styles.menuWrap}>
      <details ref={ref} className={styles.menu}>
        <summary aria-label="Post options">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="5" cy="12" r="1.8" fill="currentColor" />
            <circle cx="12" cy="12" r="1.8" fill="currentColor" />
            <circle cx="19" cy="12" r="1.8" fill="currentColor" />
          </svg>
        </summary>
        <div className={styles.menuPanel}>
          {mine ? (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (!(await confirmDialog({ title: "Delete this post?", message: "It's removed for everyone, with its likes and comments.", confirmLabel: "Delete post", tone: "danger" }))) return;
                const ok = await run({ action: "delete" }, { refresh: false });
                if (ok) {
                  if (afterDelete) router.push(afterDelete);
                  router.refresh();
                }
              }}
            >
              <Icon name="trash" size={18} /> Delete post
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setReporting(true);
                ref.current.open = false;
              }}
            >
              <Icon name="flag" size={18} /> Report post
            </button>
          )}
        </div>
      </details>
      {reporting && !done ? (
        <form
          className={styles.reportForm}
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run({ action: "report", reason, note: note.trim() }, { refresh: false });
            if (ok) setDone(true);
          }}
        >
          <fieldset>
            <legend className="label">Why are you reporting this post?</legend>
            {REASONS.map(([value, label]) => (
              <label key={value} className={styles.radio}>
                <input type="radio" name={`${uid}-reason`} value={value} checked={reason === value} onChange={() => setReason(value)} /> {label}
              </label>
            ))}
          </fieldset>
          <label className="label" htmlFor={`${uid}-note`}>
            Details (optional)
          </label>
          <textarea id={`${uid}-note`} className="input" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className={styles.inline}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "Sending…" : "Send report"}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReporting(false)}>
              Cancel
            </button>
          </div>
          <FormAlert alert={alert} />
        </form>
      ) : null}
      {done ? <p className={styles.reported} role="status">Thanks. Moderators will review this post.</p> : null}
      {!reporting ? <FormAlert alert={alert} /> : null}
    </div>
  );
}

/** Heart like toggle, comment box, and copy-link share button. */
export function PostActions({ postId, liked: initialLiked, likeCount: initialCount, commentCount, focusComment = false }) {
  const uid = useId();
  const { busy, alert, run } = usePostAction(postId);
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [commenting, setCommenting] = useState(focusComment);
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);

  async function toggle() {
    const next = !liked;
    setLiked(next);
    setCount((c) => c + (next ? 1 : -1));
    const data = await run({ action: next ? "like" : "unlike" }, { refresh: false });
    if (data) setCount(data.likeCount);
    else {
      setLiked(!next);
      setCount((c) => c + (next ? -1 : 1));
    }
  }

  async function comment(e) {
    e.preventDefault();
    if (!text.trim()) return;
    const ok = await run({ action: "comment", text: text.trim() });
    if (ok) setText("");
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/posts/${postId}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={styles.actionsWrap}>
      <div className={styles.actions}>
        <button type="button" className={styles.action} aria-pressed={liked} onClick={toggle}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 20.4s-7-4.5-9.2-8.7A5.4 5.4 0 0 1 12 6.4a5.4 5.4 0 0 1 9.2 5.3c-2.2 4.2-9.2 8.7-9.2 8.7z" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          </svg>
          <span>{count || (liked ? "Liked" : "Like")}</span>
        </button>
        <button type="button" className={styles.action} aria-expanded={commenting} aria-controls={`${uid}-comment`} onClick={() => setCommenting((v) => !v)}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 5h16v11H9l-5 4V5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          </svg>
          <span>{commentCount || "Comment"}</span>
        </button>
        <button type="button" className={styles.action} onClick={share}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 8 20 12l-5 4v-2.5C9.5 13.5 6.5 15.3 4.5 18c.8-4.4 3.8-7.5 10.5-7.8V8z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          </svg>
          <span>{copied ? "Copied" : "Share"}</span>
        </button>
      </div>
      {commenting ? (
        <form id={`${uid}-comment`} className={styles.commentForm} onSubmit={comment}>
          <label htmlFor={`${uid}-text`} className="visually-hidden">
            Write a comment
          </label>
          <input id={`${uid}-text`} className="input" value={text} maxLength={500} placeholder="Write a comment…" onChange={(e) => setText(e.target.value)} autoFocus={!focusComment} />
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !text.trim()}>
            Send
          </button>
        </form>
      ) : null}
      <FormAlert alert={alert} />
    </div>
  );
}

export function DeleteComment({ postId, commentId }) {
  const { busy, alert, run } = usePostAction(postId);
  return (
    <>
      <button type="button" className={styles.textBtn} disabled={busy} onClick={async () => (await confirmDialog({ title: "Delete this comment?", message: "This can't be undone.", confirmLabel: "Delete comment", tone: "danger" })) && run({ action: "deleteComment", commentId })}>
        Delete
      </button>
      <FormAlert alert={alert} />
    </>
  );
}
