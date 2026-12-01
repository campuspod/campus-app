"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { postJson, safeNext } from "@/lib/client/api";
import { emailDomain, normalizeDomain, normalizeEmail, rules } from "@/lib/shared/validators";
import { CodeInput, FormAlert, PasswordField, TextField } from "./fields";
import styles from "./auth.module.scss";

function collect(checks) {
  const errors = {};
  for (const [key, msg] of Object.entries(checks)) if (msg) errors[key] = msg;
  return errors;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.27A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.27V6.62H1.27a12 12 0 0 0 0 10.76l4-3.11z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0 7.31 0 3.25 2.69 1.27 6.62l4 3.11c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.91c.58.11.79-.25.79-.55v-1.93c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

// ---------------------------------------------------------------- Log in
function LoginCard({ autoFocus }) {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(null);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = collect({ email: rules.email(email), password: rules.loginPassword(password) });
    setErrors(errs);
    setAlert(null);
    if (Object.keys(errs).length) return;
    setBusy("login");
    const res = await postJson("/api/account/login", { email: normalizeEmail(email), password });
    setBusy(null);
    if (res.ok) {
      router.replace(safeNext(params.get("next")));
      router.refresh();
      return;
    }
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  async function onOAuth(provider) {
    setErrors({});
    setAlert(null);
    setBusy(provider);
    const res = await postJson("/api/account/oauth", { provider });
    setBusy(null);
    if (!res.ok) {
      setAlert({ message: res.message, tone: res.tone || "info" });
    }
  }

  return (
    <section className={`${styles.card} ${styles.loginCard} ${styles.narrow}`} aria-labelledby="login-title">
      <h1 id="login-title" className={styles.title}>
        Log in
      </h1>
      <p className={styles.sub}>Use your official college email to continue.</p>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <TextField
          label="College email"
          type="email"
          name="email"
          icon="mail"
          autoComplete="username"
          placeholder="student@college.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          autoFocus={autoFocus}
        />
        <PasswordField
          label="Password"
          name="password"
          icon="lock"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <p className={styles.right}>
          <Link className={styles.textLink} href="/forgot-password">
            Forgot password?
          </Link>
        </p>
        <FormAlert alert={alert} />
        <button className={styles.submitBtn} type="submit" disabled={Boolean(busy)}>
          <span>{busy === "login" ? "Logging in…" : "Log in"}</span>
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className={styles.divider} role="separator">
          <span>or continue with</span>
        </div>

        <div className={styles.oauthRow}>
          <button type="button" className={styles.oauthBtn} onClick={() => onOAuth("google")} disabled={Boolean(busy)}>
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>
          <button type="button" className={styles.oauthBtn} onClick={() => onOAuth("github")} disabled={Boolean(busy)}>
            <GitHubIcon />
            <span>Continue with GitHub</span>
          </button>
        </div>

        <p className={styles.switch}>
          New here?{" "}
          <Link className={styles.textLink} href="/register">
            Register
          </Link>
        </p>
      </form>
    </section>
  );
}

// ---------------------------------------------------------------- Create account
function RegisterCard({ autoFocus, email, setEmail, onUnknownDomain, onOpenRequest }) {
  const router = useRouter();
  const [stage, setStage] = useState("email"); // email → code → verified
  const [college, setCollege] = useState(null);
  const [code, setCode] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const sentFor = useRef("");

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Changing the email after a code was sent restarts verification.
  function changeEmail(v) {
    setEmail(v);
    if (sentFor.current && normalizeEmail(v) !== sentFor.current) {
      sentFor.current = "";
      setStage("email");
      setCollege(null);
      setCode("");
    }
  }

  async function sendCode() {
    const err = rules.email(email);
    setErrors(err ? { email: err } : {});
    setAlert(null);
    if (err) return;
    setBusy("send");
    const normalized = normalizeEmail(email);
    const res = await postJson("/api/account/register/send-code", { email: normalized });
    setBusy(null);
    if (res.ok) {
      sentFor.current = normalized;
      setCollege(res.data.college);
      setStage("code");
      setCooldown(res.data.resendAfter || 60);
      setAlert({ tone: "info", message: `We sent a 6-digit code to ${normalized}.` });
      return;
    }
    if (res.code === "unknown_domain") {
      onUnknownDomain(emailDomain(normalized));
      onOpenRequest();
    }
    if (res.status === 429 && res.code === "rate_limited") setCooldown(Number(res.message.match(/\d+/)?.[0]) || 60);
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  async function verify() {
    const err = rules.code(code);
    setErrors(err ? { code: err } : {});
    setAlert(null);
    if (err) return;
    setBusy("verify");
    const res = await postJson("/api/account/register/verify-code", { email: sentFor.current, code });
    setBusy(null);
    if (res.ok) {
      setStage("verified");
      setAlert({ tone: "success", message: "Email verified. Set your password to finish." });
      return;
    }
    if (res.code === "code_expired") setCode("");
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  async function complete(e) {
    e.preventDefault();
    const errs = collect({ password: rules.password(password), mobile: rules.mobile(mobile) });
    setErrors(errs);
    setAlert(null);
    if (Object.keys(errs).length) return;
    setBusy("complete");
    const res = await postJson("/api/account/register/complete", {
      email: sentFor.current,
      password,
      ...(mobile.trim() ? { mobile: mobile.trim() } : {}),
    });
    setBusy(null);
    if (res.ok) {
      router.replace(res.data.next || "/home");
      router.refresh();
      return;
    }
    if (res.code === "not_verified") setStage(sentFor.current ? "code" : "email");
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  const verified = stage === "verified";

  return (
    <section className={styles.regCard} aria-labelledby="register-title">
      <form className={styles.regForm} onSubmit={complete} noValidate>
        <div className={styles.inlineRow}>
          <TextField
            className={styles.grow}
            label="College email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@college.edu"
            value={email}
            onChange={(e) => changeEmail(e.target.value)}
            error={errors.email}
            readOnly={verified}
            autoFocus={autoFocus}
          />
          <button
            type="button"
            className={styles.sendCodeBtn}
            onClick={sendCode}
            disabled={busy === "send" || cooldown > 0 || verified}
          >
            {busy === "send" ? "Sending…" : cooldown > 0 ? `Resend in ${cooldown}s` : stage === "email" ? "Send code" : "Resend code"}
          </button>
        </div>

        <div className={styles.regDetected} data-filled={college ? "true" : undefined} aria-live="polite">
          <div className={styles.regDetectedBody}>
            {college ? (
              <>
                <span className={styles.regDetectedLabel}>College detected</span>
                <strong>{college.name}</strong>
              </>
            ) : (
              <span className={styles.regDetectedLabel}>Your college is detected from your verified email domain.</span>
            )}
          </div>
          {!college ? (
            <button type="button" className={styles.regNotListedBtn} onClick={onOpenRequest}>
              College not listed?
            </button>
          ) : null}
        </div>

        <div className="field">
          <span className="label" id="code-label">
            Email verification code
          </span>
          <div className={styles.codeLine}>
            <CodeInput value={code} onChange={setCode} disabled={stage !== "code"} error={errors.code} labelId="code-label" />
            <button
              type="button"
              className={styles.regVerifyBtn}
              onClick={verify}
              disabled={stage !== "code" || busy === "verify"}
            >
              {verified ? "Verified" : busy === "verify" ? "Verifying…" : "Verify email"}
            </button>
          </div>
          {errors.code ? <p className="field-error">{errors.code}</p> : null}
          <p className="field-hint">{verified ? "Your college email is verified." : "Verify your college email to continue."}</p>
        </div>

        <div className={styles.regPair}>
          <TextField
            label="Mobile number (optional)"
            type="tel"
            name="mobile"
            autoComplete="tel"
            placeholder="Enter mobile number"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            error={errors.mobile}
          />
          <PasswordField
            label="Password"
            name="new-password"
            autoComplete="new-password"
            placeholder="At least 10 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
        </div>
        <FormAlert alert={alert} />
        <p className={styles.regSwitch}>
          By creating an account you agree to the{" "}
          <Link className={styles.regLink} href="/terms">
            Terms of Use
          </Link>{" "}
          and{" "}
          <Link className={styles.regLink} href="/privacy">
            Privacy Policy
          </Link>
          .
        </p>
        <button className={styles.regSubmitBtn} type="submit" disabled={!verified || busy === "complete"}>
          {busy === "complete" ? "Creating account…" : "Complete registration"}
        </button>
        <p className={styles.regSwitch}>
          Already registered?{" "}
          <Link className={styles.regLink} href="/login">
            Log in
          </Link>
        </p>
      </form>
    </section>
  );
}

// ---------------------------------------------------------------- College not listed (popup modal)
function CollegeRequestModal({ open, onClose, domainHint }) {
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [domain, setDomain] = useState("");
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (domainHint) setDomain((d) => d || domainHint);
  }, [domainHint]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = collect({ name: rules.collegeName(name), website: rules.website(website), domain: rules.domain(domain) });
    setErrors(errs);
    setAlert(null);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await postJson("/api/college-requests", { name: name.trim(), website: website.trim(), domain: normalizeDomain(domain) });
    setBusy(false);
    if (res.ok) {
      setAlert({ tone: "success", message: res.data.message });
      return;
    }
    setErrors(res.fields || {});
    setAlert({ message: res.message, tone: res.tone });
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.modalDialog}
      aria-labelledby="request-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <section className={styles.regRequestBar}>
        <div className={styles.modalHeader}>
          <div className={styles.requestIntro}>
            <h2 id="request-title" className={styles.regRequestTitle}>
              College not listed?
            </h2>
            <p className={styles.regRequestSub}>Request to add your college. Subject to admin approval.</p>
          </div>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close college request popup">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <form className={styles.regRequestForm} onSubmit={onSubmit} noValidate>
          <TextField
            label="Official college name"
            name="college-name"
            placeholder="College name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            autoFocus={open}
          />
          <TextField
            label="College website"
            name="college-website"
            type="url"
            inputMode="url"
            placeholder="https://college.edu"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            error={errors.website}
          />
          <TextField
            label="Email domain"
            name="college-domain"
            placeholder="college.edu"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            error={errors.domain}
          />
          <button className={styles.regRequestBtn} type="submit" disabled={busy}>
            {busy ? "Submitting…" : "Submit for approval"}
          </button>
          <div className={styles.requestAlert}>
            <FormAlert alert={alert} />
          </div>
        </form>
      </section>
    </dialog>
  );
}

/** S03: Separate Log in and Register views with college-not-listed popup. */
export function AuthScreen({ focus = "login" }) {
  const [regEmail, setRegEmail] = useState("");
  const [unknownDomain, setUnknownDomain] = useState("");
  const [requestOpen, setRequestOpen] = useState(false);

  if (focus === "register") {
    return (
      <div className={styles.registerWrapper} data-focus="register">
        <RegisterCard
          autoFocus
          email={regEmail}
          setEmail={setRegEmail}
          onUnknownDomain={setUnknownDomain}
          onOpenRequest={() => setRequestOpen(true)}
        />
        <CollegeRequestModal
          open={requestOpen}
          onClose={() => setRequestOpen(false)}
          domainHint={unknownDomain}
        />
      </div>
    );
  }

  return (
    <div className={styles.authContainer} data-focus="login">
      <LoginCard autoFocus />
    </div>
  );
}
