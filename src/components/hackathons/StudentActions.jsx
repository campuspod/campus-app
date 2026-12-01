"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { HACKATHON_LIMITS as HL } from "@/lib/shared/hackathon-options";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import styles from "./hackathons.module.scss";

export function RegisterTeam({ hackathonId, teams, teamSize }) {
  const router = useRouter();
  const uid = useId();
  const fits = teams.filter((t) => t.size >= teamSize.min && t.size <= teamSize.max);
  const [teamId, setTeamId] = useState(fits[0]?.id || "");
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!teams.length) {
    return <p className={styles.note}>Only a team lead can register. Create a team or ask your lead to register it.</p>;
  }
  if (!fits.length) {
    return (
      <p className={styles.note}>
        None of the teams you lead has {teamSize.min}–{teamSize.max} members yet.
      </p>
    );
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setAlert(null);
    const res = await postJson(`/api/hackathons/${hackathonId}`, { action: "register", teamId });
    setBusy(false);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    router.push(res.data.next);
    router.refresh();
  }
  return (
    <form className={styles.registerForm} onSubmit={submit}>
      <div className="field">
        <label className="label" htmlFor={`${uid}-team`}>
          Team to register
        </label>
        <select id={`${uid}-team`} className="input" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
          {fits.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.size} {t.size === 1 ? "member" : "members"})
            </option>
          ))}
        </select>
      </div>
      <FormAlert alert={alert} />
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? "Registering…" : "Register team"}
      </button>
    </form>
  );
}

export function SubmitRound({ hackathonId, round, uploadsReady }) {
  const router = useRouter();
  const uid = useId();
  const [deckLink, setDeckLink] = useState(round.submission?.deckLink || "");
  const [demoLink, setDemoLink] = useState(round.submission?.demoLink || "");
  const [notes, setNotes] = useState(round.submission?.notes || "");
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    const errs = {};
    for (const [k, v] of [["deckLink", deckLink], ["demoLink", demoLink]]) {
      if (v.trim() && !/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(v.trim())) errs[k] = "Use a full https:// link.";
    }
    if (!deckLink.trim() && !demoLink.trim()) errs.demoLink = "Add a demo link or a deck link.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await postJson(`/api/hackathons/${hackathonId}`, { action: "submit", roundId: round.id, deckLink: deckLink.trim(), demoLink: demoLink.trim(), notes: notes.trim() });
    setBusy(false);
    if (!res.ok) {
      if (res.fields) setErrors(res.fields);
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    setAlert({ tone: "info", message: "Submitted. You can update it until the deadline." });
    router.refresh();
  }

  return (
    <form className={styles.submitForm} onSubmit={submit} noValidate>
      <div className="field">
        <label className="label" htmlFor={`${uid}-deck`}>
          {uploadsReady ? "Deck link" : "Deck link (uploads aren't available yet)"}
        </label>
        <span className={styles.iconInput}>
          <Icon name="link" size={18} />
          <input id={`${uid}-deck`} className="input" inputMode="url" value={deckLink} onChange={(e) => setDeckLink(e.target.value)} maxLength={HL.link} placeholder="https://link-to-your-deck" aria-invalid={errors.deckLink ? "true" : undefined} aria-describedby={errors.deckLink ? `${uid}-deck-err` : undefined} />
        </span>
        {errors.deckLink ? (
          <p id={`${uid}-deck-err`} className="field-error">
            {errors.deckLink}
          </p>
        ) : null}
      </div>
      <div className="field">
        <label className="label" htmlFor={`${uid}-demo`}>
          Demo link
        </label>
        <span className={styles.iconInput}>
          <Icon name="link" size={18} />
          <input id={`${uid}-demo`} className="input" inputMode="url" value={demoLink} onChange={(e) => setDemoLink(e.target.value)} maxLength={HL.link} placeholder="https://your-demo-link.com" aria-invalid={errors.demoLink ? "true" : undefined} aria-describedby={errors.demoLink ? `${uid}-demo-err` : undefined} />
        </span>
        {errors.demoLink ? (
          <p id={`${uid}-demo-err`} className="field-error">
            {errors.demoLink}
          </p>
        ) : null}
      </div>
      <div className="field">
        <label className="label" htmlFor={`${uid}-notes`}>
          Notes for judges (optional)
        </label>
        <textarea id={`${uid}-notes`} className="input" rows={2} value={notes} maxLength={HL.notes[1]} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <FormAlert alert={alert} />
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? "Submitting…" : round.submission ? "Update submission" : "Submit round"}
      </button>
    </form>
  );
}
