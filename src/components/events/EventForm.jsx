"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { EVENT_CATEGORIES, EVENT_LIMITS as EL } from "@/lib/shared/event-options";
import { HACKATHON_MODES } from "@/lib/shared/hackathon-options";
import { FormAlert } from "@/components/auth/fields";
import styles from "@/components/hackathons/organizer.module.scss";

const BLANK = { title: "", summary: "", description: "", category: "technology", mode: "on_campus", location: "", startsAt: "", endsAt: "", registrationClosesAt: "", capacity: "", joinLink: "" };

function toLocal(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const toIso = (v) => (v && !Number.isNaN(new Date(v).getTime()) ? new Date(v).toISOString() : "");

function validate(v) {
  const e = {};
  const len = (s) => String(s || "").trim().length;
  if (len(v.title) < EL.title[0]) e.title = "Add a title.";
  if (len(v.summary) < EL.summary[0]) e.summary = `Summarise it in at least ${EL.summary[0]} characters.`;
  if (len(v.location) < EL.location[0]) e.location = "Add the venue (or “Online”).";
  for (const k of ["registrationClosesAt", "startsAt", "endsAt"]) if (!toIso(v[k])) e[k] = "Pick a date and time.";
  if (!e.registrationClosesAt && !e.startsAt && toIso(v.registrationClosesAt) > toIso(v.startsAt)) e.registrationClosesAt = "Registration must close by the start.";
  if (!e.startsAt && !e.endsAt && toIso(v.endsAt) <= toIso(v.startsAt)) e.endsAt = "End must be after the start.";
  if (v.capacity !== "" && !(Number.isInteger(Number(v.capacity)) && Number(v.capacity) >= 1 && Number(v.capacity) <= EL.capacity[1])) e.capacity = `1–${EL.capacity[1]}, or leave empty for no limit.`;
  if (v.joinLink.trim() && !/^https:\/\/\S+$/.test(v.joinLink.trim())) e.joinLink = "Use a full https:// link.";
  return e;
}

export function EventForm({ initial, eventId, version }) {
  const router = useRouter();
  const uid = useId();
  const [v, setV] = useState(() =>
    initial
      ? { ...initial, capacity: initial.capacity === "" ? "" : String(initial.capacity), startsAt: toLocal(initial.startsAt), endsAt: toLocal(initial.endsAt), registrationClosesAt: toLocal(initial.registrationClosesAt) }
      : BLANK,
  );
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  const id = (k) => `${uid}-${k}`;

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
      capacity: v.capacity === "" ? "" : Number(v.capacity),
      joinLink: v.joinLink.trim(),
      startsAt: toIso(v.startsAt),
      endsAt: toIso(v.endsAt),
      registrationClosesAt: toIso(v.registrationClosesAt),
    };
    setBusy(true);
    const res = eventId
      ? await postJson(`/api/organizer/events/${eventId}`, { action: "update", version, values })
      : await postJson("/api/organizer/events", { values });
    if (res.ok) {
      router.push(res.data.next);
      router.refresh();
      return;
    }
    setBusy(false);
    if (res.fields) setErrors(Object.fromEntries(Object.entries(res.fields).map(([k, m]) => [k.replace(/^values\./, ""), m])));
    setAlert({ tone: res.tone, message: res.message });
  }

  const field = (k, label, control, full) => (
    <div className={`field ${full ? styles.full : ""}`}>
      <label className="label" htmlFor={id(k)}>
        {label}
      </label>
      {control}
      {errors[k] ? (
        <p id={`${id(k)}-err`} className="field-error">
          {errors[k]}
        </p>
      ) : null}
    </div>
  );
  const a = (k) => ({ id: id(k), "aria-invalid": errors[k] ? "true" : undefined, "aria-describedby": errors[k] ? `${id(k)}-err` : undefined });

  return (
    <form className={styles.formCard} onSubmit={submit} noValidate>
      <div className={styles.grid2}>
        {field("title", "Title", <input className="input" value={v.title} onChange={set("title")} maxLength={EL.title[1]} {...a("title")} />, true)}
        {field("summary", "Summary", <textarea className="input" rows={2} value={v.summary} onChange={set("summary")} maxLength={EL.summary[1]} {...a("summary")} />, true)}
        {field("description", "Details (optional)", <textarea className="input" rows={5} value={v.description} onChange={set("description")} maxLength={EL.description[1]} {...a("description")} />, true)}
        {field(
          "category",
          "Category",
          <select className="input" value={v.category} onChange={set("category")} {...a("category")}>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>,
        )}
        {field(
          "mode",
          "Mode",
          <select className="input" value={v.mode} onChange={set("mode")} {...a("mode")}>
            {HACKATHON_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>,
        )}
        {field("location", "Venue", <input className="input" value={v.location} onChange={set("location")} maxLength={EL.location[1]} placeholder="e.g. Main auditorium — or Online" {...a("location")} />)}
        {field("capacity", "Capacity (optional)", <input className="input" type="number" min={1} max={EL.capacity[1]} value={v.capacity} onChange={set("capacity")} placeholder="No limit" {...a("capacity")} />)}
        {field("startsAt", "Starts", <input type="datetime-local" className="input" value={v.startsAt} onChange={set("startsAt")} {...a("startsAt")} />)}
        {field("endsAt", "Ends", <input type="datetime-local" className="input" value={v.endsAt} onChange={set("endsAt")} {...a("endsAt")} />)}
        {field("registrationClosesAt", "Registration closes", <input type="datetime-local" className="input" value={v.registrationClosesAt} onChange={set("registrationClosesAt")} {...a("registrationClosesAt")} />)}
        {field("joinLink", "Joining link (optional, shown to registered attendees only)", <input className="input" inputMode="url" value={v.joinLink} onChange={set("joinLink")} placeholder="https://" {...a("joinLink")} />)}
      </div>
      <FormAlert alert={alert} />
      <div className={styles.actions}>
        <Link href={eventId ? `/organizer/events/${eventId}` : "/organizer/events"} className="btn btn-outline">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : eventId ? "Save changes" : "Create draft"}
        </button>
      </div>
    </form>
  );
}
