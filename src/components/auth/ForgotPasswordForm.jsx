"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/client/api";
import { normalizeEmail, rules } from "@/lib/shared/validators";
import { CodeInput, FormAlert, PasswordField, TextField } from "./fields";
import styles from "./auth.module.scss";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [stage, setStage] = useState("request"); // request → reset
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  async function request(e) {
    e.preventDefault();
    const err = rules.email(email);
    setErrors(err ? { email: err } : {});
    setAlert(null);
    if (err) return;
    setBusy(true);
    const res = await postJson("/api/account/password/request", { email: normalizeEmail(email) });
    setBusy(false);
    if (res.ok) {
      setStage("reset");
      setAlert({ tone: "info", message: res.data.message });
      return;
    }
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  async function reset(e) {
    e.preventDefault();
    const errs = {};
    const c = rules.code(code);
    const p = rules.password(password);
    if (c) errs.code = c;
    if (p) errs.password = p;
    setErrors(errs);
    setAlert(null);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await postJson("/api/account/password/reset", { email: normalizeEmail(email), code, password });
    setBusy(false);
    if (res.ok) {
      router.replace("/login");
      return;
    }
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  return (
    <section className={`${styles.card} ${styles.narrow}`} aria-labelledby="fp-title">
      <h1 id="fp-title" className={styles.title}>
        Reset password
      </h1>
      <p className={styles.sub}>
        {stage === "request" ? "We'll email a 6-digit code to your college email." : "Enter the code and choose a new password."}
      </p>
      <form className={styles.form} onSubmit={stage === "request" ? request : reset} noValidate>
        <TextField
          label="College email"
          type="email"
          icon="mail"
          autoComplete="username"
          placeholder="student@college.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          readOnly={stage === "reset"}
          autoFocus
        />
        {stage === "reset" ? (
          <>
            <div className="field">
              <span className="label" id="fp-code">
                Reset code
              </span>
              <CodeInput value={code} onChange={setCode} error={errors.code} labelId="fp-code" />
              {errors.code ? <p className="field-error">{errors.code}</p> : null}
            </div>
            <PasswordField
              label="New password"
              icon="lock"
              autoComplete="new-password"
              placeholder="At least 10 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />
          </>
        ) : null}
        <FormAlert alert={alert} />
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {stage === "request" ? (busy ? "Sending…" : "Send reset code") : busy ? "Saving…" : "Set new password"}
        </button>
        <p className={styles.switch}>
          <Link className={styles.textLink} href="/login">
            Back to log in
          </Link>
        </p>
      </form>
    </section>
  );
}
