"use client";

import { useState } from "react";
import { postJson } from "@/lib/client/api";
import { Icon } from "./icons";
import styles from "./AdminShell.module.scss";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true);
    setError("");
    const res = await postJson("/api/account/logout", {});
    if (res.ok) {
      window.location.assign("/");
      return;
    }
    setBusy(false);
    setError(res.message);
  }
  return (
    <>
      <button type="button" className={`btn btn-ghost btn-sm ${styles.signOut}`} aria-label="Sign out" onClick={signOut} disabled={busy}>
        <Icon name="logout" size={18} />
        <span>{busy ? "Signing out…" : "Sign out"}</span>
      </button>
      {error ? <span className="visually-hidden" role="alert">{error}</span> : null}
    </>
  );
}
