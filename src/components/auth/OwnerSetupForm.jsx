"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { postJson } from "@/lib/client/api";
import { rules } from "@/lib/shared/validators";
import { FormAlert, PasswordField, TextField } from "./fields";
import styles from "./auth.module.scss";

/** One-time owner setup. The token comes from the URL fragment and is removed from the address bar. */
export function OwnerSetupForm() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.location.hash.slice(1);
    setToken(/^[A-Za-z0-9_-]{32,128}$/.test(t) ? t : "");
    if (t) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (name.trim().length < 2) errs.name = "Enter your name.";
    const p = rules.password(password);
    if (p) errs.password = p;
    setErrors(errs);
    setAlert(null);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await postJson("/api/setup/owner", { token, name: name.trim(), password });
    setBusy(false);
    if (res.ok) {
      if (res.data.message) setAlert({ tone: "success", message: res.data.message });
      router.replace(res.data.next || "/admin");
      return;
    }
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  return (
    <section className={`${styles.card} ${styles.narrow}`} aria-labelledby="owner-title">
      <h1 id="owner-title" className={styles.title}>
        Owner setup
      </h1>
      {token === "" ? (
        <p className="form-alert" style={{ marginTop: 16 }} data-tone="error" role="alert">
          This page needs the one-time link printed by <code>npm run owner:setup</code>. Ask the operator to run it again.
        </p>
      ) : (
        <>
          <p className={styles.sub}>Create the platform owner account. This link works once.</p>
          <form className={styles.form} onSubmit={onSubmit} noValidate>
            <TextField
              label="Your name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              autoFocus
            />
            <PasswordField
              label="Password"
              icon="lock"
              autoComplete="new-password"
              placeholder="At least 10 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />
            <FormAlert alert={alert} />
            <button className="btn btn-primary btn-block" type="submit" disabled={busy || !token}>
              {busy ? "Creating owner…" : "Create owner account"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
