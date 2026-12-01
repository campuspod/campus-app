"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import o from "@/components/hackathons/organizer.module.scss";
import { confirmDialog } from "@/lib/client/dialog";

function useAction(period) {
  const router = useRouter();
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);
  async function run(body, { confirm, success } = {}) {
    if (confirm && !(await confirmDialog({ title: "Please confirm", message: confirm, confirmLabel: "Confirm" }))) return null;
    setBusy(body.action);
    setAlert(null);
    const res = await postJson(`/api/admin/rewards/${period}`, body);
    setBusy(null);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return null;
    }
    if (success) setAlert({ tone: "info", message: success });
    router.refresh();
    return res.data;
  }
  return { busy, alert, run };
}

export function RewardForm({ period, initial, status, locked }) {
  const uid = useId();
  const { busy, alert, run } = useAction(period);
  const [v, setV] = useState(initial || { title: "", description: "", eligibility: "" });
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  return (
    <form
      className={o.formCard}
      onSubmit={(e) => {
        e.preventDefault();
        run({ action: "save", values: { title: v.title.trim(), description: v.description.trim(), eligibility: v.eligibility.trim() } }, { success: "Saved." });
      }}
    >
      <div className="field">
        <label className="label" htmlFor={`${uid}-t`}>Reward title</label>
        <input id={`${uid}-t`} className="input" value={v.title} onChange={set("title")} maxLength={80} disabled={locked} placeholder="e.g. One-month paid internship" />
      </div>
      <div className="field">
        <label className="label" htmlFor={`${uid}-d`}>Description</label>
        <textarea id={`${uid}-d`} className="input" rows={2} value={v.description} onChange={set("description")} maxLength={400} disabled={locked} />
      </div>
      <div className="field">
        <label className="label" htmlFor={`${uid}-e`}>Eligibility rules (shown to students)</label>
        <textarea id={`${uid}-e`} className="input" rows={4} value={v.eligibility} onChange={set("eligibility")} maxLength={1500} disabled={locked} />
      </div>
      <FormAlert alert={alert} />
      <div className={o.inline}>
        {!locked ? (
          <button type="submit" className="btn btn-outline btn-sm" disabled={Boolean(busy)}>
            {busy === "save" ? "Saving…" : "Save draft"}
          </button>
        ) : null}
        {status === "draft" ? (
          <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={() => run({ action: "publish" }, { confirm: "Publish this reward? Students will see it on the Rewards page." })}>
            Publish reward
          </button>
        ) : null}
      </div>
    </form>
  );
}

export function PublishStandings({ period, disabled }) {
  const { busy, alert, run } = useAction(period);
  return (
    <div className={o.blockAction}>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={Boolean(busy) || disabled}
        onClick={() => run({ action: "publishStandings" }, { confirm: "Freeze and publish this month's standings? This can't be undone or re-run." })}
      >
        {busy ? "Publishing…" : "Publish standings"}
      </button>
      <FormAlert alert={alert} />
    </div>
  );
}

export function AwardButton({ period, userId, name, disabled }) {
  const { busy, alert, run } = useAction(period);
  return (
    <span className={o.action}>
      <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy) || disabled} onClick={() => run({ action: "award", userId }, { confirm: `Award this month's reward to ${name}? This is final and notifies them.` })}>
        {busy ? "Awarding…" : "Award"}
      </button>
      <FormAlert alert={alert} />
    </span>
  );
}
