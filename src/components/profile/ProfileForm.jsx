"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson, sendForm } from "@/lib/client/api";
import { rules } from "@/lib/shared/validators";
import { GRAD_YEAR_RANGE, PROFILE_LIMITS as PL, SOCIAL_HINT, cleanSkill, normalizeSocial } from "@/lib/shared/profile-rules";
import { PHOTO_TYPES, photoFileError } from "@/lib/shared/images";
import { FormAlert } from "@/components/auth/fields";
import { Icon } from "@/components/admin/icons";
import { Avatar } from "@/components/app/Avatar";
import styles from "./profile.module.scss";

const UPLOADS_OFF = "File uploads aren't configured yet, so this can't be added for now.";

function Section({ icon, title, children }) {
  const id = useId();
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.sectionHead}>
        <span className={styles.tile}>
          <Icon name={icon} size={22} />
        </span>
        <h2 id={id} className={styles.sectionTitle}>
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function UploadButton({ ready, label, className = "" }) {
  return (
    <button type="button" className={`btn btn-accent btn-sm ${className}`} disabled={!ready} title={ready ? undefined : UPLOADS_OFF}>
      <Icon name="upload" size={18} /> {label}
    </button>
  );
}

export function PhotoControl({ name, image, ready }) {
  const router = useRouter();
  const uid = useId();
  const input = useRef(null);
  const [src, setSrc] = useState(image || null);
  const [busy, setBusy] = useState(null);
  const [alert, setAlert] = useState(null);

  async function onPick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAlert(null);
    const problem = photoFileError(file);
    if (problem) return setAlert({ tone: "error", message: problem });
    const form = new FormData();
    form.append("file", file);
    setBusy("upload");
    const res = await sendForm("/api/profile/photo", form);
    setBusy(null);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    setSrc(res.data.image);
    router.refresh();
  }

  async function remove() {
    setAlert(null);
    setBusy("remove");
    const res = await sendForm("/api/profile/photo", null, "DELETE");
    setBusy(null);
    if (!res.ok) return setAlert({ tone: res.tone, message: res.message });
    setSrc(null);
    router.refresh();
  }

  return (
    <div className={styles.photo}>
      <Avatar name={name} image={src} size={140} label={src ? "Your profile photo" : undefined} />
      {ready ? (
        <>
          <input ref={input} type="file" accept={PHOTO_TYPES.join(",")} className="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={onPick} />
          <button type="button" className="btn btn-accent btn-sm" onClick={() => input.current?.click()} disabled={Boolean(busy)} aria-describedby={`${uid}-photo-note`}>
            <Icon name="upload" size={18} /> {busy === "upload" ? "Uploading…" : src ? "Change photo" : "Upload photo"}
          </button>
          {src ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={remove} disabled={Boolean(busy)}>
              {busy === "remove" ? "Removing…" : "Remove photo"}
            </button>
          ) : null}
          <p id={`${uid}-photo-note`} className={styles.uploadNote}>
            JPEG, PNG or WebP, up to 5 MB.
          </p>
          <FormAlert alert={alert} />
        </>
      ) : (
        <>
          <UploadButton ready={false} label="Upload photo" />
          <p className={styles.uploadNote}>Photo uploads aren&apos;t available yet.</p>
        </>
      )}
    </div>
  );
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SkillInput({ skills, onChange, error }) {
  const id = useId();
  const [draft, setDraft] = useState("");
  function add() {
    const s = cleanSkill(draft);
    if (!s) return;
    if (s.length > PL.skill[1] || skills.length >= PL.skills) return;
    if (!skills.some((x) => x.toLowerCase() === s.toLowerCase())) onChange([...skills, s]);
    setDraft("");
  }
  return (
    <Field id={id} label="Skills" error={error} hint={`Press Enter to add. Up to ${PL.skills}.`}>
      <div className={styles.chips}>
        {skills.map((s) => (
          <span key={s} className={styles.chip}>
            {s}
            <button type="button" onClick={() => onChange(skills.filter((x) => x !== s))} aria-label={`Remove ${s}`}>
              <Icon name="x" size={14} />
            </button>
          </span>
        ))}
        <input
          id={id}
          className={styles.chipInput}
          value={draft}
          maxLength={PL.skill[1]}
          placeholder={skills.length >= PL.skills ? "Skill limit reached" : "Add skill"}
          disabled={skills.length >= PL.skills}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !draft && skills.length) {
              onChange(skills.slice(0, -1));
            }
          }}
          onBlur={add}
          aria-describedby={`${id}-hint`}
        />
      </div>
    </Field>
  );
}

/** Repeating portfolio rows (achievements / projects / certificates). */
function ListEditor({ icon, title, help, items, onChange, blank, columns, addLabel, uploadLabel, uploadsReady, errors }) {
  const uid = useId();
  const update = (i, key, value) => onChange(items.map((it, j) => (j === i ? { ...it, [key]: value } : it)));
  return (
    <div className={styles.portfolioRow}>
      <div className={styles.portfolioIntro}>
        <span className={styles.tile}>
          <Icon name={icon} size={22} />
        </span>
        <div>
          <h3 className={styles.portfolioTitle}>{title}</h3>
          <p className={styles.portfolioHelp}>{help}</p>
        </div>
      </div>
      <div className={styles.portfolioItems}>
        {items.map((item, i) => (
          <div key={i} className={styles.itemRow}>
            {columns.map((c) => {
              const id = `${uid}-${i}-${c.key}`;
              const err = errors?.[`${i}.${c.key}`];
              return (
                <div key={c.key} className={c.wide ? styles.itemWide : undefined}>
                  <label className="visually-hidden" htmlFor={id}>
                    {`${c.placeholder} ${i + 1}`}
                  </label>
                  <input
                    id={id}
                    className="input"
                    placeholder={c.placeholder}
                    value={item[c.key]}
                    maxLength={c.max}
                    onChange={(e) => update(i, c.key, e.target.value)}
                    aria-invalid={err ? "true" : undefined}
                    aria-describedby={err ? `${id}-err` : undefined}
                  />
                  {err ? (
                    <p id={`${id}-err`} className="field-error">
                      {err}
                    </p>
                  ) : null}
                </div>
              );
            })}
            <button type="button" className={styles.removeItem} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove ${title.toLowerCase()} ${i + 1}`}>
              <Icon name="x" size={16} />
            </button>
          </div>
        ))}
        <div className={styles.itemActions}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...items, { ...blank }])} disabled={items.length >= PL.listItems}>
            <Icon name="plus" size={16} /> {addLabel}
          </button>
          <UploadButton ready={uploadsReady} label={uploadLabel} />
        </div>
      </div>
    </div>
  );
}

function clientErrors(v) {
  const e = {};
  const name = v.name.trim();
  if (name.length < PL.name[0]) e.name = `Full name needs at least ${PL.name[0]} characters.`;
  if (v.gradYear && !(Number(v.gradYear) >= GRAD_YEAR_RANGE[0] && Number(v.gradYear) <= GRAD_YEAR_RANGE[1])) {
    e.gradYear = `Enter a year between ${GRAD_YEAR_RANGE[0]} and ${GRAD_YEAR_RANGE[1]}.`;
  }
  for (const k of ["github", "linkedin"]) if (normalizeSocial(k, v[k]) === null) e[k] = SOCIAL_HINT[k];
  v.achievements.forEach((a, i) => {
    if (a.title.trim().length < 2) e[`achievements.${i}.title`] = "Add a title or remove this row.";
  });
  v.projects.forEach((p, i) => {
    if (p.title.trim().length < 2) e[`projects.${i}.title`] = "Add a title or remove this row.";
    const linkErr = rules.link(p.link);
    if (linkErr) e[`projects.${i}.link`] = linkErr;
  });
  v.certificates.forEach((c, i) => {
    if (c.name.trim().length < 2) e[`certificates.${i}.name`] = "Add a name or remove this row.";
  });
  return e;
}

export function ProfileForm({ initial, college, uploadsReady, photosReady = false, image = null, completed }) {
  const router = useRouter();
  const uid = useId();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }));
  const setList = (key) => (list) => setV((s) => ({ ...s, [key]: list }));
  const sub = (prefix) =>
    Object.fromEntries(Object.entries(errors).filter(([k]) => k.startsWith(`${prefix}.`)).map(([k, m]) => [k.slice(prefix.length + 1), m]));
  const describe = (id, key, hint) => (errors[key] ? `${id}-err` : hint ? `${id}-hint` : undefined);

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    const found = clientErrors(v);
    setErrors(found);
    if (Object.keys(found).length) {
      setAlert({ tone: "error", message: "Check the highlighted fields." });
      return;
    }
    setBusy(true);
    const res = await postJson("/api/profile", { values: { ...v, gradYear: v.gradYear ? String(v.gradYear) : "" } });
    if (res.ok) {
      router.push(res.data.next);
      router.refresh();
      return;
    }
    setBusy(false);
    if (res.fields) setErrors(Object.fromEntries(Object.entries(res.fields).map(([k, m]) => [k.replace(/^values\./, ""), m])));
    setAlert({ tone: res.tone, message: res.message });
  }

  const ids = Object.fromEntries(["name", "college", "program", "gradYear", "city", "about", "github", "linkedin"].map((k) => [k, `${uid}-${k}`]));

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Section icon="user" title="Profile details">
        <div className={styles.details}>
          <PhotoControl name={v.name} image={image} ready={photosReady} />
          <div className={styles.detailFields}>
            <Field id={ids.name} label="Full name" error={errors.name}>
              <input id={ids.name} className="input" value={v.name} onChange={set("name")} maxLength={PL.name[1]} autoComplete="name" aria-invalid={errors.name ? "true" : undefined} aria-describedby={describe(ids.name, "name")} />
            </Field>
            <div className="field">
              <label className="label" htmlFor={ids.college}>
                College
              </label>
              <div className={styles.locked}>
                <input id={ids.college} className="input" value={college?.name || "Not linked to a college"} readOnly aria-describedby={`${ids.college}-note`} />
                <Icon name="lock" size={18} className={styles.lockIcon} />
              </div>
              <p id={`${ids.college}-note`} className={styles.verified}>
                {college ? (
                  <>
                    <Icon name="check" size={16} /> Verified at registration
                  </>
                ) : (
                  "Admin and owner accounts aren't tied to a college."
                )}
              </p>
            </div>
            <div className={styles.twoCol}>
              <Field id={ids.program} label="Program (optional)" error={errors.program}>
                <input id={ids.program} className="input" value={v.program} onChange={set("program")} maxLength={PL.program[1]} placeholder="e.g. Computer Science" />
              </Field>
              <Field id={ids.gradYear} label="Graduation year (optional)" error={errors.gradYear}>
                <input id={ids.gradYear} className="input" value={v.gradYear} onChange={set("gradYear")} inputMode="numeric" maxLength={4} placeholder="e.g. 2027" aria-invalid={errors.gradYear ? "true" : undefined} aria-describedby={describe(ids.gradYear, "gradYear")} />
              </Field>
            </div>
            <Field id={ids.city} label="City (optional)" error={errors.city}>
              <input id={ids.city} className="input" value={v.city} onChange={set("city")} maxLength={PL.city[1]} autoComplete="address-level2" />
            </Field>
            <Field id={ids.about} label="About (optional)" error={errors.about} hint={`${v.about.length}/${PL.about[1]}`}>
              <textarea id={ids.about} className="input" rows={3} value={v.about} onChange={set("about")} maxLength={PL.about[1]} aria-describedby={describe(ids.about, "about", true)} />
            </Field>
          </div>
        </div>
      </Section>

      <Section icon="link" title="Social profiles">
        <div className={styles.twoColDivided}>
          <Field id={ids.github} label="GitHub profile" error={errors.github}>
            <input id={ids.github} className="input" value={v.github} onChange={set("github")} placeholder="github.com/username" inputMode="url" aria-invalid={errors.github ? "true" : undefined} aria-describedby={describe(ids.github, "github")} />
          </Field>
          <Field id={ids.linkedin} label="LinkedIn profile" error={errors.linkedin}>
            <input id={ids.linkedin} className="input" value={v.linkedin} onChange={set("linkedin")} placeholder="linkedin.com/in/username" inputMode="url" aria-invalid={errors.linkedin ? "true" : undefined} aria-describedby={describe(ids.linkedin, "linkedin")} />
          </Field>
        </div>
      </Section>

      <Section icon="doc" title="Resume & skills">
        <div className={styles.twoColDivided}>
          <div className="field">
            <span className="label">Resume</span>
            <div className={styles.dropzone} aria-disabled={!uploadsReady}>
              <Icon name="doc" size={26} />
              <div>
                <p className={styles.dropTitle}>Upload resume</p>
                <p className={styles.dropHint}>{uploadsReady ? "PDF or DOCX" : "Uploads aren't configured yet"}</p>
              </div>
            </div>
          </div>
          <SkillInput skills={v.skills} onChange={setList("skills")} error={errors.skills} />
        </div>
      </Section>

      <Section icon="briefcase" title="Portfolio">
        <div className={styles.portfolio}>
          <ListEditor
            icon="trophy"
            title="Achievements"
            help="Add your key achievements (e.g., hackathons, competitions, awards)."
            items={v.achievements}
            onChange={setList("achievements")}
            blank={{ title: "" }}
            columns={[{ key: "title", placeholder: "Achievement title", max: PL.itemTitle[1], wide: true }]}
            addLabel="Add achievement"
            uploadLabel="Attach proof"
            uploadsReady={uploadsReady}
            errors={sub("achievements")}
          />
          <ListEditor
            icon="laptop"
            title="Projects"
            help="Showcase the projects you've built (e.g., college, personal, open source)."
            items={v.projects}
            onChange={setList("projects")}
            blank={{ title: "", link: "", description: "" }}
            columns={[
              { key: "title", placeholder: "Project title", max: PL.itemTitle[1] },
              { key: "link", placeholder: "Project link", max: 500 },
              { key: "description", placeholder: "Short description", max: PL.itemDetail[1], wide: true },
            ]}
            addLabel="Add project"
            uploadLabel="Attach file"
            uploadsReady={uploadsReady}
            errors={sub("projects")}
          />
          <ListEditor
            icon="award"
            title="Certificates"
            help="Add your relevant certifications (e.g., courses, workshops, industry programs)."
            items={v.certificates}
            onChange={setList("certificates")}
            blank={{ name: "", issuer: "" }}
            columns={[
              { key: "name", placeholder: "Certificate name", max: PL.itemTitle[1] },
              { key: "issuer", placeholder: "Issued by (optional)", max: 100 },
            ]}
            addLabel="Add certificate"
            uploadLabel="Upload certificate"
            uploadsReady={uploadsReady}
            errors={sub("certificates")}
          />
        </div>
        <div className={styles.footer}>
          <FormAlert alert={alert} />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : completed ? "Save changes" : "Save & continue"} <Icon name="arrow" size={18} />
          </button>
        </div>
      </Section>
    </form>
  );
}
