"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson, sendForm } from "@/lib/client/api";
import { PHOTO_TYPES, photoFileError } from "@/lib/shared/images";
import { rules } from "@/lib/shared/validators";
import { FormAlert } from "@/components/auth/fields";
import { Avatar } from "@/components/app/Avatar";
import { Icon } from "@/components/admin/icons";
import styles from "./feed.module.scss";

const MAX = 1000;
const LANGS = [
  ["javascript", "JavaScript"],
  ["python", "Python"],
  ["java", "Java"],
  ["cpp", "C++"],
  ["c", "C"],
  ["html", "HTML"],
  ["css", "CSS"],
  ["sql", "SQL"],
  ["other", "Other"],
];

const TYPES = [
  { kind: "photo", label: "Photo", icon: "upload" },
  { kind: "code", label: "Code", icon: "code" },
  { kind: "achievement", label: "Achievement", icon: "trophy" },
  { kind: "poll", label: "Poll", icon: "bars" },
];

const PLACEHOLDER = {
  text: "Share an update, achievement or something you're building…",
  code: "Say something about this code (optional)",
  achievement: "Tell the story behind it (optional)",
  photo: "Add a caption (optional)",
  poll: "Ask a question…",
};

/** S02 composer: text, photo (F18, when Cloudinary is configured), code snippet, achievement or poll. */
export function Composer({ user, photosReady = false }) {
  const router = useRouter();
  const uid = useId();
  const [kind, setKind] = useState("text");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState({ language: "javascript", source: "" });
  const [ach, setAch] = useState({ title: "", link: "" });
  const [options, setOptions] = useState(["", ""]);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [alt, setAlt] = useState("");
  const fileInput = useRef(null);

  // Free the local preview when it changes or the composer unmounts.
  useEffect(() => () => (photo ? URL.revokeObjectURL(photo.preview) : undefined), [photo]);

  function choosePhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = photoFileError(file);
    if (problem) {
      setAlert({ tone: "error", message: problem });
      return;
    }
    setAlert(null);
    setPhoto({ file, preview: URL.createObjectURL(file) });
  }

  function reset() {
    setKind("text");
    setText("");
    setCode({ language: "javascript", source: "" });
    setAch({ title: "", link: "" });
    setOptions(["", ""]);
    setPhoto(null);
    setAlt("");
    setOpen(false);
  }

  function pick(next) {
    setAlert(null);
    setOpen(true);
    setKind((k) => (k === next ? "text" : next));
  }

  const trimmedOptions = options.map((o) => o.trim());
  const canPost =
    !busy &&
    (kind === "text"
      ? Boolean(text.trim())
      : kind === "photo"
        ? Boolean(photo)
        : kind === "code"
        ? Boolean(code.source.trim())
        : kind === "achievement"
          ? ach.title.trim().length >= 3
          : Boolean(text.trim()) && trimmedOptions.filter(Boolean).length >= 2);

  async function submit(e) {
    e.preventDefault();
    setAlert(null);
    if (kind === "photo") {
      const form = new FormData();
      form.append("file", photo.file);
      form.append("text", text.trim());
      form.append("alt", alt.trim());
      setBusy(true);
      const res = await sendForm("/api/posts/photo", form);
      setBusy(false);
      if (!res.ok) {
        const first = res.fields ? Object.values(res.fields)[0] : null;
        setAlert({ tone: res.tone, message: first || res.message });
        return;
      }
      reset();
      router.refresh();
      return;
    }
    let body;
    if (kind === "text") body = { kind, text: text.trim() };
    if (kind === "code") body = { kind, text: text.trim(), code };
    if (kind === "achievement") {
      const linkErr = rules.link(ach.link);
      if (linkErr) {
        setAlert({ tone: "error", message: linkErr });
        return;
      }
      body = { kind, text: text.trim(), achievement: { title: ach.title.trim(), link: ach.link.trim() } };
    }
    if (kind === "poll") {
      const opts = trimmedOptions.filter(Boolean);
      if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) {
        setAlert({ tone: "error", message: "Poll options must be different." });
        return;
      }
      body = { kind, text: text.trim(), poll: { options: opts } };
    }
    setBusy(true);
    const res = await postJson("/api/posts", body);
    setBusy(false);
    if (!res.ok) {
      const first = res.fields ? Object.values(res.fields)[0] : null;
      setAlert({ tone: res.tone, message: first || res.message });
      return;
    }
    reset();
    router.refresh();
  }

  return (
    <form className={styles.composer} onSubmit={submit}>
      <div className={styles.composerTop}>
        <Avatar name={user.name || user.email} image={user.image} size={40} />
        <div className={styles.composerBody}>
          <label htmlFor={`${uid}-text`} className="visually-hidden">
            {kind === "poll" ? "Poll question" : "Post text"}
          </label>
          <textarea
            id={`${uid}-text`}
            className={`input ${styles.composerInput}`}
            rows={open ? 3 : 1}
            maxLength={kind === "poll" ? 300 : MAX}
            placeholder={PLACEHOLDER[kind]}
            value={text}
            onFocus={() => setOpen(true)}
            onChange={(e) => setText(e.target.value)}
          />

        {kind === "photo" ? (
          <div className={styles.extra}>
            <input ref={fileInput} type="file" accept={PHOTO_TYPES.join(",")} className="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={choosePhoto} />
            {photo ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.photoPreview} src={photo.preview} alt="Selected photo preview" />
                <div className={styles.inline}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileInput.current?.click()} disabled={busy}>
                    Change photo
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPhoto(null)} disabled={busy}>
                    Remove photo
                  </button>
                </div>
                <div className="field">
                  <label className="label" htmlFor={`${uid}-alt`}>
                    Describe the photo (optional, for screen readers)
                  </label>
                  <input id={`${uid}-alt`} className="input" maxLength={200} value={alt} onChange={(e) => setAlt(e.target.value)} />
                </div>
              </>
            ) : (
              <button type="button" className={styles.photoPick} onClick={() => fileInput.current?.click()}>
                <Icon name="upload" size={20} /> Choose a photo
                <span className={styles.muted}>JPEG, PNG or WebP, up to 5 MB</span>
              </button>
            )}
          </div>
        ) : null}

        {kind === "code" ? (
          <div className={styles.extra}>
            <label className="visually-hidden" htmlFor={`${uid}-lang`}>
              Language
            </label>
            <select id={`${uid}-lang`} className={`input ${styles.langSelect}`} value={code.language} onChange={(e) => setCode((c) => ({ ...c, language: e.target.value }))}>
              {LANGS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <label className="visually-hidden" htmlFor={`${uid}-code`}>
              Code
            </label>
            <textarea
              id={`${uid}-code`}
              className={styles.codeInput}
              rows={8}
              maxLength={5000}
              spellCheck={false}
              placeholder="Paste your code here"
              value={code.source}
              onChange={(e) => setCode((c) => ({ ...c, source: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === "Tab" && !e.shiftKey) {
                  e.preventDefault();
                  const el = e.currentTarget;
                  const { selectionStart: s, selectionEnd: end } = el;
                  const next = `${code.source.slice(0, s)}  ${code.source.slice(end)}`;
                  setCode((c) => ({ ...c, source: next }));
                  requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
                }
              }}
            />
          </div>
        ) : null}

        {kind === "achievement" ? (
          <div className={styles.extraGrid}>
            <div className="field">
              <label className="label" htmlFor={`${uid}-ach`}>
                Achievement
              </label>
              <input id={`${uid}-ach`} className="input" maxLength={120} placeholder="e.g. Finalist, Smart India Hackathon" value={ach.title} onChange={(e) => setAch((a) => ({ ...a, title: e.target.value }))} />
            </div>
            <div className="field">
              <label className="label" htmlFor={`${uid}-link`}>
                Link (optional)
              </label>
              <input id={`${uid}-link`} className="input" inputMode="url" maxLength={500} placeholder="https://" value={ach.link} onChange={(e) => setAch((a) => ({ ...a, link: e.target.value }))} />
            </div>
          </div>
        ) : null}

        {kind === "poll" ? (
          <div className={styles.extra}>
            {options.map((o, i) => (
              <div key={i} className={styles.optionRow}>
                <label className="visually-hidden" htmlFor={`${uid}-o${i}`}>
                  Option {i + 1}
                </label>
                <input id={`${uid}-o${i}`} className="input" maxLength={80} placeholder={`Option ${i + 1}`} value={o} onChange={(e) => setOptions((list) => list.map((x, j) => (j === i ? e.target.value : x)))} />
                {options.length > 2 ? (
                  <button type="button" className={styles.iconBtn} aria-label={`Remove option ${i + 1}`} onClick={() => setOptions((list) => list.filter((_, j) => j !== i))}>
                    <Icon name="x" size={16} />
                  </button>
                ) : null}
              </div>
            ))}
            {options.length < 4 ? (
              <button type="button" className={styles.addOption} onClick={() => setOptions((list) => [...list, ""])}>
                <Icon name="plus" size={16} /> Add option
              </button>
            ) : null}
          </div>
        ) : null}

        </div>
      </div>

      <div className={styles.composerFoot}>
        <div className={styles.types} role="group" aria-label="Post type">
          {TYPES.map((t) =>
            t.kind === "photo" && !photosReady ? (
              <span key={t.kind} className={styles.typeBtn} aria-disabled="true" title="Photo uploads aren't available yet">
                <Icon name={t.icon} size={15} /> {t.label}
              </span>
            ) : (
              <button key={t.kind} type="button" className={styles.typeBtn} aria-pressed={kind === t.kind} onClick={() => pick(t.kind)}>
                <Icon name={t.icon} size={15} /> {t.label}
              </button>
            ),
          )}
        </div>
        <div className={styles.composerActions}>
          {open ? (
            <span className={styles.muted}>
              {text.length}/{kind === "poll" ? 300 : MAX}
            </span>
          ) : null}
          <button type="submit" className={styles.postBtn} disabled={!canPost}>
            {busy ? (kind === "photo" ? "Uploading…" : "Posting…") : "Post"}
          </button>
        </div>
      </div>
      {!photosReady && open ? <p className={styles.muted}>Photos aren&apos;t available yet.</p> : null}
      <FormAlert alert={alert} />
    </form>
  );
}
