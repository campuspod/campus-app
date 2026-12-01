"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { postJson } from "@/lib/client/api";
import { Avatar } from "@/components/app/Avatar";
import { Icon } from "@/components/admin/icons";
import { StatePanel } from "@/components/ui/StatePanel";
import styles from "./messages.module.scss";

const THREAD_POLL_MS = 4000;
const INBOX_POLL_MS = 12000;
const TEXT_MAX = 2000;

const TABS = [
  { key: "direct", label: "Direct messages", empty: { title: "No conversations yet", body: "Open a member's profile and choose Message. Connected members can chat straight away." } },
  { key: "requests", label: "Requests", empty: { title: "No message requests", body: "When someone you aren't connected with writes to you, their message waits here." } },
  { key: "teams", label: "Team chats", empty: { title: "No team chats", body: "Every team you create or join has a chat here." } },
];

const hrefFor = (kind, id) => `/messages?kind=${kind}&id=${id}`;

async function getJson(url) {
  try {
    const res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data, message: data?.error?.message };
  } catch {
    return { ok: false, status: 0, message: "You appear to be offline. New messages will load when you reconnect." };
  }
}

function when(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { day: "numeric", month: "short" });
}

/** Run `fn` every `ms` while the tab is visible, and right away when it becomes visible again. */
function usePoll(fn, ms, enabled) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  }, [fn]);
  useEffect(() => {
    if (!enabled) return undefined;
    const tick = () => {
      if (document.visibilityState === "visible") ref.current();
    };
    const timer = setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ms, enabled]);
}

function ConversationList({ rows, kind, activeKey }) {
  return (
    <ul className={styles.list}>
      {rows.map((r) => {
        const key = `${kind}:${r.id}`;
        return (
          <li key={r.id}>
            <Link className={styles.entry} href={hrefFor(kind, r.id)} aria-current={key === activeKey ? "page" : undefined} scroll={false}>
              {kind === "team" ? (
                <span className={styles.teamMark} aria-hidden="true">
                  <Icon name="people" size={20} />
                </span>
              ) : (
                <Avatar name={r.title} image={r.image} size={40} />
              )}
              <span className={styles.entryText}>
                <span className={styles.entryTop}>
                  <strong>{r.title}</strong>
                  {r.at ? (
                    <time className={styles.entryTime} dateTime={r.at} suppressHydrationWarning>
                      {when(r.at)}
                    </time>
                  ) : null}
                </span>
                {r.status ? <span className={styles.entryStatus}>{r.status}</span> : null}
                {r.text ? <span className={styles.entryPreview}>{r.text}</span> : null}
              </span>
              {r.unread ? (
                <span className={styles.dot}>
                  <span className="visually-hidden">Unread</span>
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Composer({ thread, onSend, sending }) {
  const [text, setText] = useState("");
  const request = thread.state === "can_request";
  const submit = async () => {
    const value = text.trim();
    if (!value || sending) return;
    const ok = await onSend(value);
    if (ok) setText("");
  };
  return (
    <form
      className={styles.composer}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className={request ? "label" : "visually-hidden"} htmlFor="message-text">
        {request ? "Introduce yourself" : `Message ${thread.title}`}
      </label>
      {request ? <p className={styles.hint}>You aren&apos;t connected, so this goes to {thread.title} as a message request. You can send more once they accept.</p> : null}
      <div className={styles.composerRow}>
        <textarea
          id="message-text"
          className={`input ${styles.textarea}`}
          rows={request ? 3 : 2}
          maxLength={TEXT_MAX}
          value={text}
          placeholder={request ? "Say who you are and why you're reaching out" : "Write a message"}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit();
            }
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()}>
          {sending ? "Sending…" : request ? "Send request" : "Send"}
        </button>
      </div>
      {text.length > TEXT_MAX - 200 ? <p className={styles.hint}>{TEXT_MAX - text.length} characters left</p> : null}
    </form>
  );
}

function ThreadPane({ data, onSend, onDecide, sending, pending, error, lost, backHref }) {
  const { thread, messages } = data;
  const scroller = useRef(null);
  const stick = useRef(true);
  const count = messages.length + (pending ? 1 : 0);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [count]);

  return (
    <section className={styles.thread} aria-labelledby="thread-title">
      <header className={styles.threadHead}>
        <Link href={backHref} className={styles.back}>
          <Icon name="arrow" size={18} className={styles.backIcon} /> Back to inbox
        </Link>
        <div className={styles.threadWho}>
          {thread.kind === "team" ? (
            <span className={styles.teamMark} aria-hidden="true">
              <Icon name="people" size={22} />
            </span>
          ) : (
            <Avatar name={thread.title} image={thread.image} size={44} />
          )}
          <div>
            <h2 id="thread-title" className={styles.threadTitle}>
              {thread.title}
            </h2>
            <p className={styles.threadMeta}>
              {thread.kind === "team" ? (
                <>
                  Team chat · {thread.memberCount} {thread.memberCount === 1 ? "member" : "members"} · <Link href={`/teams/${thread.id}`}>Team page</Link>
                </>
              ) : (
                <Link href={`/profile/${thread.id}`}>View profile</Link>
              )}
            </p>
          </div>
        </div>
      </header>

      <div
        ref={scroller}
        className={styles.history}
        role="log"
        aria-live="polite"
        aria-label={`Messages with ${thread.title}`}
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {messages.length || pending ? (
          <ol className={styles.messages}>
            {messages.map((m) => (
              <li key={m.id} className={styles.message} data-mine={m.mine || undefined}>
                {m.intro ? <span className={styles.introTag}>Message request</span> : null}
                {thread.kind === "team" && !m.mine ? <span className={styles.sender}>{m.name}</span> : null}
                <p className={styles.body}>{m.text}</p>
                <time className={styles.time} dateTime={m.at} suppressHydrationWarning>
                  {when(m.at)}
                </time>
              </li>
            ))}
            {pending ? (
              <li className={styles.message} data-mine data-pending>
                <p className={styles.body}>{pending}</p>
                <span className={styles.time}>Sending…</span>
              </li>
            ) : null}
          </ol>
        ) : (
          <p className={styles.historyEmpty}>{thread.kind === "team" ? "No messages yet. Say hello to your team." : thread.state === "can_request" ? "No messages yet." : "No messages yet. Start the conversation."}</p>
        )}
      </div>

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}

      {lost ? (
        <p className={styles.notice} role="status">
          You no longer have access to this conversation.
        </p>
      ) : thread.state === "open" || thread.state === "can_request" ? (
        <Composer thread={thread} onSend={onSend} sending={sending} />
      ) : thread.state === "pending_in" ? (
        <div className={styles.decide}>
          <p>{thread.title} isn&apos;t connected with you and sent a message request. Accept to reply; reject to stop further messages.</p>
          <div className={styles.decideButtons}>
            <button type="button" className="btn btn-primary" disabled={sending} onClick={() => onDecide("accept")}>
              Accept
            </button>
            <button type="button" className="btn btn-outline" disabled={sending} onClick={() => onDecide("reject")}>
              Reject
            </button>
          </div>
        </div>
      ) : thread.state === "pending_out" ? (
        <p className={styles.notice} role="status">
          <strong>Request sent.</strong> You can send more messages once {thread.title} accepts.
        </p>
      ) : (
        <p className={styles.notice} role="status">
          This message request was declined. You can message each other once you&apos;re connected.
        </p>
      )}
    </section>
  );
}

export function Messenger({ initialInbox, initial, initialTab, missing }) {
  const [box, setBox] = useState(initialInbox);
  const [tab, setTab] = useState(initialTab);
  const [data, setData] = useState(initial);
  const [sending, setSending] = useState(false);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [inboxError, setInboxError] = useState("");
  const [lost, setLost] = useState(false);
  const activeKey = data ? `${data.thread.kind}:${data.thread.id}` : null;

  const refreshInbox = useCallback(async () => {
    const r = await getJson("/api/messages");
    if (r.ok) {
      setBox(r.data);
      setInboxError("");
    } else setInboxError(r.message || "Couldn't refresh the inbox.");
  }, []);

  const refreshThread = useCallback(async () => {
    if (!data || lost) return;
    const r = await getJson(hrefFor(data.thread.kind, data.thread.id).replace("/messages", "/api/messages"));
    if (r.ok) setData(r.data);
    else if (r.status === 404) setLost(true);
  }, [data, lost]);

  usePoll(refreshInbox, INBOX_POLL_MS, true);
  usePoll(refreshThread, THREAD_POLL_MS, Boolean(data) && !lost);

  const write = async (body, optimistic) => {
    setSending(true);
    setError("");
    if (optimistic) setPending(optimistic);
    const r = await postJson("/api/messages", { kind: data.thread.kind, id: data.thread.id, ...body });
    setPending("");
    setSending(false);
    if (r.ok) {
      setData(r.data);
      void refreshInbox();
      return true;
    }
    if (r.status === 404) setLost(true);
    setError(r.status === 429 ? r.message : r.message || "Couldn't send. Your message is kept; try again.");
    if (r.status === 409) void refreshThread();
    return false;
  };

  const counts = { direct: box.direct.length, requests: box.requestCount, teams: box.teams.length };
  const rows = tab === "requests" ? box.requests : tab === "teams" ? box.teams : box.direct;
  const tabInfo = TABS.find((t) => t.key === tab);
  const rowKind = tab === "teams" ? "team" : "direct";

  return (
    <div className={styles.layout} data-view={data || missing ? "thread" : "list"}>
      <nav className={styles.inbox} aria-label="Conversations">
        <div className={styles.tabs} role="group" aria-label="Inbox">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={tab === t.key}
              data-checked={tab === t.key || undefined}
              className={styles.tab}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              {t.key === "requests" && counts.requests ? <span className={styles.count}>{counts.requests}</span> : null}
            </button>
          ))}
        </div>
        <div className={styles.inboxPanel} aria-label={tabInfo.label} role="region">
          {inboxError ? (
            <p className={styles.inlineError} role="status">
              {inboxError}
            </p>
          ) : null}
          {rows.length ? <ConversationList rows={rows} kind={rowKind} activeKey={activeKey} /> : <StatePanel variant="empty" compact title={tabInfo.empty.title} body={tabInfo.empty.body} />}
          {tab === "direct" ? (
            <p className={styles.inboxFoot}>
              <Link href="/connections">Your connections</Link> · <Link href="/students">Find members</Link>
            </p>
          ) : null}
        </div>
      </nav>

      <div className={styles.pane}>
        {data ? (
          <ThreadPane
            data={data}
            sending={sending}
            pending={pending}
            error={error}
            lost={lost}
            backHref={`/messages?tab=${tab}`}
            onSend={(text) => write({ action: "send", text }, text)}
            onDecide={(action) => write({ action })}
          />
        ) : missing ? (
          <div className={styles.thread}>
            <Link href="/messages" className={styles.back}>
              <Icon name="arrow" size={18} className={styles.backIcon} /> Back to inbox
            </Link>
            <StatePanel variant="no-match" title="Conversation unavailable" body="It doesn't exist, or you don't have access to it." action={{ href: "/messages", label: "Back to inbox" }} />
          </div>
        ) : (
          <div className={styles.placeholder}>
            <StatePanel variant="empty" title="Choose a conversation" body="Pick a direct message, a request or a team chat to read it here." />
          </div>
        )}
      </div>
    </div>
  );
}
