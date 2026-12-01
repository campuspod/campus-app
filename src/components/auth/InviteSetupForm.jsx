"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { postJson } from "@/lib/client/api";
import { rules } from "@/lib/shared/validators";
import { FormAlert, PasswordField } from "./fields";
import styles from "./auth.module.scss";

/** F30: accept a one-time invite. The token comes from the URL fragment and is removed from the address bar. */
export function InviteSetupForm() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [invite, setInvite] = useState(null);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.location.hash.slice(1);
    const ok = /^[A-Za-z0-9_-]{32,128}$/.test(t);
    setToken(ok ? t : "");
    if (t) window.history.replaceState(null, "", window.location.pathname);
    if (ok) {
      postJson("/api/setup/invite", { action: "peek", token: t }).then((res) => {
        if (res.ok) setInvite(res.data);
        else setAlert({ message: res.message, tone: res.tone });
      });
    }
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    const p = rules.password(password);
    setErrors(p ? { password: p } : {});
    setAlert(null);
    if (p) return;
    setBusy(true);
    const res = await postJson("/api/setup/invite", { action: "complete", token, password });
    setBusy(false);
    if (res.ok) {
      router.replace(res.data.next || "/home");
      return;
    }
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  return (
    <section className={`${styles.card} ${styles.narrow}`} aria-labelledby="invite-title">
      <h1 id="invite-title" className={styles.title}>
        Accept your invite
      </h1>
      {token === "" ? (
        <p className="form-alert" style={{ marginTop: 16 }} data-tone="error" role="alert">
          This page needs the one-time invite link you were sent. Ask for a new one.
        </p>
      ) : (
        <>
          {invite ? (
            <p className={styles.sub}>
              Creating the Campus Pod account for <strong>{invite.name}</strong> ({invite.email}). Choose your password. Only you will know it.
            </p>
          ) : null}
          <form className={styles.form} onSubmit={onSubmit} noValidate>
            <PasswordField
              label="Password"
              icon="lock"
              autoComplete="new-password"
              placeholder="At least 10 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              autoFocus
            />
            <FormAlert alert={alert} />
            <button className="btn btn-primary btn-block" type="submit" disabled={busy || !invite}>
              {busy ? "Creating account…" : "Create my account"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
