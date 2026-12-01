"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { formatDateTime } from "@/lib/shared/format";
import { OPPORTUNITY_MODES, OPPORTUNITY_TYPES } from "@/lib/shared/opportunity-options";
import { labelFor } from "@/lib/shared/team-options";
import { FormAlert } from "@/components/auth/fields";
import { StatePanel } from "@/components/ui/StatePanel";
import { PromotedCard } from "@/components/cms/PromotedCard";
import { ItemForm } from "./ItemForm";
import styles from "./ItemManager.module.scss";
import { confirmDialog } from "@/lib/client/dialog";
import { splitPoints } from "@/lib/shared/interview";

const EMPTY = {
  draft: (noun) => ({ title: `No ${noun} drafts`, body: `Create a ${noun} to start. Drafts aren't visible to students.` }),
  published: (noun) => ({ title: `Nothing published`, body: `Published ${noun}s appear here while they're scheduled or running.` }),
  archived: (noun) => ({ title: `Nothing archived`, body: `Archived ${noun}s are kept here for the record.` }),
};

function windowState(item, now) {
  if (item.status !== "published") return null;
  if (new Date(item.startsAt) > now) return "Scheduled";
  if (item.endsAt && new Date(item.endsAt) <= now) return "Ended";
  return "Live";
}

function Row({ kind, item, colleges, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  const audience = item.audience === "all" ? "Everyone" : colleges.find((c) => c.id === item.audience)?.name || "One college";
  const state = windowState(item, new Date());

  async function act(action) {
    if (action === "archive" && !(await confirmDialog({ title: "Archive this item?", message: "Archived items can't be edited or published again.", confirmLabel: "Archive", tone: "danger" }))) return;
    setBusy(action);
    setAlert(null);
    const res = await postJson(`/api/admin/items/${kind}/${item.id}`, { action, version: item.version });
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    onChanged();
  }

  if (editing) {
    return (
      <li className={styles.row}>
        <ItemForm
          kind={kind}
          item={item}
          colleges={colleges}
          onCancel={() => setEditing(false)}
          onDone={() => {
            setEditing(false);
            onChanged();
          }}
        />
      </li>
    );
  }

  return (
    <li className={styles.row}>
      <div className={styles.summary}>
        {kind === "placements" ? (
          <div className={styles.thumb}>
            <PromotedCard item={item} preview />
          </div>
        ) : null}
        <div className={styles.text}>
          <h2 className={styles.title}>
            {item.title}
            {state ? (
              <span className={styles.pill} data-state={state}>
                {state}
              </span>
            ) : null}
          </h2>
          {kind === "announcements" ? <p className={styles.body}>{item.body}</p> : null}
          {kind === "placements" ? <p>Sponsor: {item.sponsor}</p> : null}
          {kind === "interviewQuestions" ? (
            <p className={styles.meta}>
              {item.round === "hr" ? "HR" : "Technical"}
              {item.skill ? ` · ${item.skill}` : ""} · {splitPoints(item.keyPoints).length} key points
            </p>
          ) : null}
          {kind === "opportunities" ? (
            <>
              <p>
                {item.organization} · {labelFor(OPPORTUNITY_TYPES, item.type)} · {item.location} ({labelFor(OPPORTUNITY_MODES, item.workMode)})
                {item.compensation ? ` · ${item.compensation}` : ""}
              </p>
              <p className={styles.meta}>Apply: {item.applyLink}</p>
              <p className={styles.meta}>Source: {item.sourceLink}</p>
            </>
          ) : null}
          {item.link ? <p className={styles.meta}>Link: {item.link}</p> : null}
          <p className={styles.meta}>
            {audience} · {formatDateTime(item.startsAt)} → {item.endsAt ? formatDateTime(item.endsAt) : "no end date"}
          </p>
        </div>
      </div>
      <FormAlert alert={alert} />
      {item.status !== "archived" ? (
        <div className={styles.actions}>
          {item.status === "draft" ? (
            <>
              <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={() => act("publish")}>
                {busy === "publish" ? "Publishing…" : "Publish"}
              </button>
              <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => setEditing(true)}>
                Edit
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => act("unpublish")}>
              {busy === "unpublish" ? "Unpublishing…" : "Unpublish to edit"}
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => act("archive")}>
            {busy === "archive" ? "Archiving…" : "Archive"}
          </button>
        </div>
      ) : null}
    </li>
  );
}

export function ItemManager({ kind, tab, noun, items, colleges }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const refresh = () => router.refresh();

  return (
    <div className={styles.manager}>
      {creating ? (
        <div className={styles.create}>
          <h2 className={styles.createTitle}>New {noun}</h2>
          <ItemForm
            kind={kind}
            colleges={colleges}
            onCancel={() => setCreating(false)}
            onDone={() => {
              setCreating(false);
              if (tab === "draft") refresh();
              else router.push(`/admin/${kind}`);
            }}
          />
        </div>
      ) : (
        <button type="button" className={`btn btn-primary ${styles.newBtn}`} onClick={() => setCreating(true)}>
          New {noun}
        </button>
      )}
      {items.length ? (
        <ul className={styles.list}>
          {items.map((item) => (
            <Row key={`${item.id}-${item.version}`} kind={kind} item={item} colleges={colleges} onChanged={refresh} />
          ))}
        </ul>
      ) : (
        <StatePanel variant="empty" {...EMPTY[tab](noun)} />
      )}
    </div>
  );
}
