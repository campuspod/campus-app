"use client";

import { useId, useState } from "react";
import { postJson } from "@/lib/client/api";
import { CMS_SECTIONS, checkContentField } from "@/lib/shared/cms-fields";
import { FormAlert } from "@/components/auth/fields";
import { formatDateTime } from "@/lib/shared/format";
import styles from "./AdminForms.module.scss";

/** Draft → publish editor for one site-content section (brand or landing). */
export function ContentSectionForm({ initial }) {
  const uid = useId();
  const { fields } = CMS_SECTIONS[initial.key];
  const [section, setSection] = useState(initial);
  const [values, setValues] = useState(initial.draft);
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(null);

  const dirty = fields.some((f) => values[f.name] !== section.draft[f.name]);
  const differsFromPublished = fields.some((f) => values[f.name] !== section.published[f.name]);

  function validate() {
    const next = {};
    for (const f of fields) {
      const msg = checkContentField(f, values[f.name]);
      if (msg) next[f.name] = msg;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function send(action) {
    setAlert(null);
    if (action !== "discard" && !validate()) {
      setAlert({ tone: "error", message: "Check the highlighted fields." });
      return;
    }
    setBusy(action);
    const body = action === "discard" ? { action, version: section.version } : { action, version: section.version, values };
    const res = await postJson(`/api/admin/content/${initial.key}`, body);
    setBusy(null);
    if (!res.ok) {
      if (res.fields) {
        setErrors(Object.fromEntries(Object.entries(res.fields).map(([k, v]) => [k.replace(/^values\./, ""), v])));
      }
      setAlert({ tone: res.tone, message: res.message });
      return;
    }
    setSection(res.data);
    setValues(res.data.draft);
    setErrors({});
    setAlert({
      tone: "info",
      message:
        action === "publish" ? "Published. Visitors see the new copy now." : action === "save" ? "Draft saved. Visitors don't see it until you publish." : "Draft discarded.",
    });
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        send("save");
      }}
    >
      <div className={styles.grid}>
        {fields.map((f) => {
          const id = `${uid}-${f.name}`;
          const err = errors[f.name];
          const Tag = f.multiline ? "textarea" : "input";
          return (
            <div key={f.name} className={`field ${f.multiline ? styles.wide : ""}`}>
              <label className="label" htmlFor={id}>
                {f.label}
              </label>
              <Tag
                id={id}
                className="input"
                value={values[f.name] ?? ""}
                maxLength={f.max}
                rows={f.multiline ? 2 : undefined}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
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
      </div>

      <p className={styles.status} aria-live="polite">
        {section.hasDraft ? "Unpublished draft saved" : section.isPublished ? "Live content" : "Using the default copy"}
        {section.publishedAt ? ` · Published ${formatDateTime(section.publishedAt)}` : ""}
        {dirty ? " · Unsaved changes" : ""}
      </p>
      <FormAlert alert={alert} />
      <div className={styles.buttons}>
        <button type="submit" className="btn btn-outline btn-sm" disabled={Boolean(busy) || !dirty}>
          {busy === "save" ? "Saving…" : "Save draft"}
        </button>
        <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy) || (!differsFromPublished && section.isPublished)} onClick={() => send("publish")}>
          {busy === "publish" ? "Publishing…" : "Publish"}
        </button>
        {section.hasDraft ? (
          <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(busy)} onClick={() => send("discard")}>
            {busy === "discard" ? "Discarding…" : "Discard draft"}
          </button>
        ) : null}
      </div>
    </form>
  );
}
