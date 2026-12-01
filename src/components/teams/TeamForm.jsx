"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { cleanSkill } from "@/lib/shared/profile-rules";
import { TEAM_LIMITS as TL, TEAM_STATUSES, TEAM_TYPES, WORK_MODES, labelFor } from "@/lib/shared/team-options";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import { TeamArt } from "./TeamArt";
import styles from "./teams.module.scss";

const BLANK_ROLE = { title: "", skills: [], openings: "1", contribution: "" };
export const BLANK_TEAM = { name: "", type: "startup", summary: "", about: "", workMode: "remote", commitment: "", status: "recruiting", roles: [BLANK_ROLE] };

function Segmented({ label, name, options, value, onChange, required }) {
  return (
    <fieldset className={styles.segField}>
      <legend className="label">
        {label}
        {required ? <span className={styles.req} aria-hidden="true"> *</span> : null}
      </legend>
      <div className={styles.segmented}>
        {options.map((o) => (
          <label key={o.value} className={styles.segOption} data-checked={value === o.value || undefined}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="visually-hidden" />
            <Icon name={o.icon} size={18} /> {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SkillTags({ id, skills, onChange, invalid, describedBy }) {
  const [draft, setDraft] = useState("");
  function add() {
    const s = cleanSkill(draft);
    if (!s || s.length > TL.skill[1] || skills.length >= TL.skillsPerRole[1]) return;
    if (!skills.some((x) => x.toLowerCase() === s.toLowerCase())) onChange([...skills, s]);
    setDraft("");
  }
  return (
    <div className={styles.tagBox} data-invalid={invalid || undefined}>
      {skills.map((s) => (
        <span key={s} className={styles.tag}>
          {s}
          <button type="button" onClick={() => onChange(skills.filter((x) => x !== s))} aria-label={`Remove ${s}`}>
            <Icon name="x" size={14} />
          </button>
        </span>
      ))}
      <input
        id={id}
        className={styles.tagInput}
        value={draft}
        maxLength={TL.skill[1]}
        placeholder={skills.length ? "" : "Type and press Enter"}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !draft && skills.length) onChange(skills.slice(0, -1));
        }}
        onBlur={add}
        aria-invalid={invalid ? "true" : undefined}
        aria-describedby={describedBy}
      />
    </div>
  );
}

function validate(v) {
  const e = {};
  const len = (s) => String(s || "").trim().length;
  if (len(v.name) < TL.name[0]) e.name = `Team name needs at least ${TL.name[0]} characters.`;
  if (len(v.summary) < TL.summary[0]) e.summary = `Describe it in at least ${TL.summary[0]} characters.`;
  if (len(v.commitment) < TL.commitment[0]) e.commitment = "Add the time commitment, e.g. 5 hours per week.";
  v.roles.forEach((r, i) => {
    if (len(r.title) < TL.roleTitle[0]) e[`roles.${i}.title`] = "Add the role.";
    if (!r.skills.length) e[`roles.${i}.skills`] = "Add at least one skill.";
    const n = Number(r.openings);
    if (!Number.isInteger(n) || n < TL.openings[0] || n > TL.openings[1]) e[`roles.${i}.openings`] = `1–${TL.openings[1]}.`;
  });
  return e;
}

/** Create (no teamId) or edit (lead) a team, with the S10 listing preview. */
export function TeamForm({ initial = BLANK_TEAM, teamId, version }) {
  const router = useRouter();
  const uid = useId();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (val) => setV((s) => ({ ...s, [k]: val }));
  const setRole = (i, k, val) => setV((s) => ({ ...s, roles: s.roles.map((r, j) => (j === i ? { ...r, [k]: val } : r)) }));
  const err = (k) => errors[k];
  const ids = (k) => `${uid}-${k}`;

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    const found = validate(v);
    setErrors(found);
    if (Object.keys(found).length) {
      setAlert({ tone: "error", message: "Check the highlighted fields." });
      return;
    }
    setBusy(true);
    const values = { ...v, roles: v.roles.map((r) => ({ ...r, openings: Number(r.openings) })) };
    const res = teamId
      ? await postJson(`/api/teams/${teamId}`, { action: "update", version, values })
      : await postJson("/api/teams", { values });
    if (res.ok) {
      router.push(res.data.next);
      router.refresh();
      return;
    }
    setBusy(false);
    if (res.fields) setErrors(Object.fromEntries(Object.entries(res.fields).map(([k, m]) => [k.replace(/^values\./, ""), m])));
    setAlert({ tone: res.tone, message: res.code === "profile_required" ? res.message : res.message });
  }

  const firstRole = v.roles[0];
  const text = (k, label, opts = {}) => (
    <div className={`field ${opts.wide ? styles.wide : ""}`}>
      <label className="label" htmlFor={ids(k)}>
        {label}
        {opts.required ? <span className={styles.req} aria-hidden="true"> *</span> : null}
      </label>
      {opts.multiline ? (
        <textarea id={ids(k)} className="input" rows={opts.rows || 2} value={v[k]} maxLength={opts.max} onChange={(e) => set(k)(e.target.value)} aria-invalid={err(k) ? "true" : undefined} aria-describedby={err(k) ? `${ids(k)}-err` : undefined} aria-required={opts.required || undefined} />
      ) : (
        <input id={ids(k)} className="input" value={v[k]} maxLength={opts.max} placeholder={opts.placeholder} onChange={(e) => set(k)(e.target.value)} aria-invalid={err(k) ? "true" : undefined} aria-describedby={err(k) ? `${ids(k)}-err` : undefined} aria-required={opts.required || undefined} />
      )}
      {err(k) ? (
        <p id={`${ids(k)}-err`} className="field-error">
          {err(k)}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className={styles.createLayout}>
      <form className={styles.formCard} onSubmit={submit} noValidate>
        <div className={styles.formGrid}>
          {text("name", "Team name", { required: true, max: TL.name[1] })}
          <Segmented label="Team type" name={`${uid}-type`} options={TEAM_TYPES} value={v.type} onChange={set("type")} required />
          {text("summary", "What are you building?", { required: true, multiline: true, max: TL.summary[1] })}
          <Segmented label="Work mode" name={`${uid}-mode`} options={WORK_MODES} value={v.workMode} onChange={set("workMode")} required />
          {text("commitment", "Time commitment", { required: true, max: TL.commitment[1], placeholder: "e.g. 5 hours per week" })}
          <div className="field">
            <label className="label" htmlFor={ids("status")}>
              Target status
            </label>
            <select id={ids("status")} className="input" value={v.status} onChange={(e) => set("status")(e.target.value)}>
              {TEAM_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          {teamId ? text("about", "About the project (optional)", { multiline: true, rows: 4, max: TL.about[1], wide: true }) : null}
        </div>

        <div className={styles.rolesBlock}>
          <h2 className={styles.blockTitle}>Open roles</h2>
          <p className={styles.blockHelp}>Add the roles you&apos;re looking for and the required skills.</p>
          {v.roles.map((r, i) => (
            <div key={i} className={styles.roleRow}>
              <div className="field">
                <label className="label" htmlFor={ids(`r${i}t`)}>
                  Role<span className={styles.req} aria-hidden="true"> *</span>
                </label>
                <input id={ids(`r${i}t`)} className="input" value={r.title} maxLength={TL.roleTitle[1]} onChange={(e) => setRole(i, "title", e.target.value)} aria-invalid={err(`roles.${i}.title`) ? "true" : undefined} aria-describedby={err(`roles.${i}.title`) ? `${ids(`r${i}t`)}-err` : undefined} />
                {err(`roles.${i}.title`) ? <p id={`${ids(`r${i}t`)}-err`} className="field-error">{err(`roles.${i}.title`)}</p> : null}
              </div>
              <div className="field">
                <label className="label" htmlFor={ids(`r${i}s`)}>
                  Skills (add tags)<span className={styles.req} aria-hidden="true"> *</span>
                </label>
                <SkillTags id={ids(`r${i}s`)} skills={r.skills} onChange={(list) => setRole(i, "skills", list)} invalid={Boolean(err(`roles.${i}.skills`))} describedBy={err(`roles.${i}.skills`) ? `${ids(`r${i}s`)}-err` : undefined} />
                {err(`roles.${i}.skills`) ? <p id={`${ids(`r${i}s`)}-err`} className="field-error">{err(`roles.${i}.skills`)}</p> : null}
              </div>
              <div className="field">
                <label className="label" htmlFor={ids(`r${i}o`)}>
                  Openings<span className={styles.req} aria-hidden="true"> *</span>
                </label>
                <input id={ids(`r${i}o`)} className="input" type="number" min={TL.openings[0]} max={TL.openings[1]} value={r.openings} onChange={(e) => setRole(i, "openings", e.target.value)} aria-invalid={err(`roles.${i}.openings`) ? "true" : undefined} />
                {err(`roles.${i}.openings`) ? <p className="field-error">{err(`roles.${i}.openings`)}</p> : null}
              </div>
              <button type="button" className={styles.trash} onClick={() => setV((s) => ({ ...s, roles: s.roles.filter((_, j) => j !== i) }))} disabled={v.roles.length <= 1} aria-label={`Remove role ${i + 1}`}>
                <Icon name="trash" size={20} />
              </button>
              <div className={`field ${styles.roleWide}`}>
                <label className="label" htmlFor={ids(`r${i}c`)}>
                  Contribution (optional)
                </label>
                <input id={ids(`r${i}c`)} className="input" value={r.contribution} maxLength={TL.contribution[1]} placeholder="What will this person work on?" onChange={(e) => setRole(i, "contribution", e.target.value)} />
              </div>
            </div>
          ))}
          <button type="button" className={styles.addRole} onClick={() => setV((s) => ({ ...s, roles: [...s.roles, { ...BLANK_ROLE }] }))} disabled={v.roles.length >= TL.roles[1]}>
            <Icon name="plus" size={18} /> Add another role
          </button>
        </div>

        <FormAlert alert={alert} />
        <div className={styles.formActions}>
          <Link href={teamId ? `/teams/${teamId}` : "/teams"} className="btn btn-outline">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : teamId ? "Save changes" : "Create team"}
          </button>
        </div>
      </form>

      <aside className={styles.previewCard} aria-label="Listing preview">
        <h2 className={styles.previewTitle}>Listing preview</h2>
        <div className={styles.previewArt}>
          <TeamArt type={v.type} />
        </div>
        <p className={styles.previewName}>{v.name.trim() || "Team name"}</p>
        <p className={styles.previewSummary}>{v.summary.trim() || "What you're building appears here."}</p>
        <dl className={styles.previewFacts}>
          <div>
            <dt>
              <Icon name="people" size={20} /> Open role
            </dt>
            <dd>
              {firstRole?.title ? <span className={styles.openTag}>{firstRole.title}</span> : <span className={styles.muted}>Add a role</span>}
              <span className={styles.previewSkills}>
                {firstRole?.skills.map((s) => (
                  <span key={s} className={styles.skillTag}>
                    {s}
                  </span>
                ))}
              </span>
            </dd>
          </div>
          <div>
            <dt>
              <Icon name="clock" size={20} /> Time commitment
            </dt>
            <dd>{v.commitment.trim() || <span className={styles.muted}>Not set</span>}</dd>
          </div>
          <div>
            <dt>
              <Icon name="laptop" size={20} /> Work mode
            </dt>
            <dd>{labelFor(WORK_MODES, v.workMode)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
