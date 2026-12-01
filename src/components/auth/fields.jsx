"use client";

import { useId, useRef, useState } from "react";
import styles from "./auth.module.scss";

function FieldIcon({ name }) {
  if (name === "mail") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.65" />
        <path d="m3.6 7 8.4 5.8L20.4 7" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "lock") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="11" width="16" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.65" />
        <path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      </svg>
    );
  }
  return null;
}

export function TextField({ label, error, hint, icon, id, className = "", ...props }) {
  const auto = useId();
  const fieldId = id || auto;
  const errId = `${fieldId}-err`;
  const hintId = `${fieldId}-hint`;
  const control = (
    <input
      id={fieldId}
      className={`input ${icon ? styles.hasIcon : ""}`}
      aria-invalid={error ? "true" : undefined}
      aria-describedby={[error ? errId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined}
      {...props}
    />
  );

  return (
    <div className={`field ${className}`}>
      <label className="label" htmlFor={fieldId}>
        {label}
      </label>
      {icon ? (
        <div className={styles.inputWrap}>
          <span className={styles.inputIcon} aria-hidden="true">
            <FieldIcon name={icon} />
          </span>
          {control}
        </div>
      ) : (
        control
      )}
      {hint && !error ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errId} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordField({ label, error, icon, id, ...props }) {
  const auto = useId();
  const fieldId = id || auto;
  const [shown, setShown] = useState(false);
  return (
    <div className="field">
      <label className="label" htmlFor={fieldId}>
        {label}
      </label>
      <div className={`${styles.pw} ${icon ? styles.inputWrap : ""}`}>
        {icon ? (
          <span className={styles.inputIcon} aria-hidden="true">
            <FieldIcon name={icon} />
          </span>
        ) : null}
        <input
          id={fieldId}
          className={`input ${icon ? styles.hasIcon : ""}`}
          type={shown ? "text" : "password"}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${fieldId}-err` : undefined}
          {...props}
        />
        <button
          type="button"
          className={styles.eye}
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.7" />
            {shown ? <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.7" /> : null}
          </svg>
        </button>
      </div>
      {error ? (
        <p id={`${fieldId}-err`} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Six single-digit boxes; supports typing, backspace, arrows and paste. */
export function CodeInput({ value, onChange, disabled, error, labelId }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  function setAt(i, d) {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, 6));
  }

  function handlePaste(e) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    e.preventDefault();
    onChange(text);
    refs.current[Math.min(text.length, 5)]?.focus();
  }

  return (
    <div className={styles.codeRow} role="group" aria-labelledby={labelId} data-invalid={error ? "true" : undefined}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`input ${styles.codeBox}`}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          value={d}
          disabled={disabled}
          aria-invalid={error ? "true" : undefined}
          onPaste={handlePaste}
          onChange={(e) => {
            const ch = e.target.value.replace(/\D/g, "").slice(-1);
            setAt(i, ch);
            if (ch && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
          }}
        />
      ))}
    </div>
  );
}

export function FormAlert({ alert }) {
  if (!alert) return null;
  return (
    <p className="form-alert" data-tone={alert.tone || "error"} role={alert.tone === "error" ? "alert" : "status"}>
      {alert.message}
    </p>
  );
}
