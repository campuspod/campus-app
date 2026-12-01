"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./notifications.module.scss";

export function MarkAllRead() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await postJson("/api/notifications", { action: "readAll" });
        setBusy(false);
        router.refresh();
      }}
    >
      <Icon name="check" size={16} /> Mark all as read
    </button>
  );
}

const TOPICS = [
  ["team", "userPlus", "Team requests", "Connection and team join requests"],
  ["hackathon", "trophy", "Hackathons", "Registrations, judging and published scores"],
  ["event", "calendar", "Event updates", "Changes and cancellations for events you joined"],
  ["social", "doc", "Posts", "Likes and comments on your posts"],
  ["quiz", "clipboard", "Quiz reminders", "Upcoming quizzes and deadline alerts"],
];

function Toggle({ id, checked, onChange, disabled, label, hint, icon }) {
  return (
    <div className={styles.pref}>
      <span className={styles.prefIcon}>
        <Icon name={icon} size={20} />
      </span>
      <label htmlFor={id} className={styles.prefText}>
        <strong>{label}</strong>
        <small>{hint}</small>
      </label>
      <input id={id} type="checkbox" role="switch" className={styles.switch} checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled} />
    </div>
  );
}

export function PrefsForm({ initial, emailAvailable }) {
  const router = useRouter();
  const uid = useId();
  const [prefs, setPrefs] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const set = (k) => (v) => setPrefs((p) => ({ ...p, [k]: v }));

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setAlert(null);
    const res = await postJson("/api/notifications", { action: "prefs", prefs });
    setBusy(false);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    setPrefs(res.data.prefs);
    setAlert({ tone: "info", message: "Preferences saved." });
    router.refresh();
  }

  return (
    <form className={styles.prefs} onSubmit={save}>
      <p className={styles.muted}>Choose what you want to be notified about and how you receive updates.</p>
      {TOPICS.map(([key, icon, label, hint]) => (
        <Toggle key={key} id={`${uid}-${key}`} icon={icon} label={label} hint={hint} checked={prefs[key]} onChange={set(key)} />
      ))}
      <p className={styles.channels}>Delivery channels</p>
      <Toggle id={`${uid}-inApp`} icon="laptop" label="In app" hint="Get notifications inside Campus Pod" checked={prefs.inApp} onChange={set("inApp")} />
      <Toggle
        id={`${uid}-email`}
        icon="doc"
        label="Email"
        hint={emailAvailable ? "Receive important updates by email" : "Email delivery isn't configured yet"}
        checked={emailAvailable && prefs.email}
        onChange={set("email")}
        disabled={!emailAvailable}
      />
      <FormAlert alert={alert} />
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        <Icon name="check" size={18} /> {busy ? "Saving…" : "Save preferences"}
      </button>
    </form>
  );
}
