"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client/api";
import { FormAlert } from "@/components/auth/fields";
import styles from "./events.module.scss";
import { confirmDialog, promptDialog } from "@/lib/client/dialog";

function useAction(url) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  async function run(body, success) {
    setBusy(true);
    setAlert(null);
    const res = await postJson(url, body);
    setBusy(false);
    if (!res.ok) {
      setAlert({ tone: res.tone, message: res.message });
      if (res.status === 409) router.refresh();
      return;
    }
    if (success) setAlert({ tone: "info", message: success });
    router.refresh();
  }
  return { busy, alert, run };
}

/** Student RSVP: register / cancel registration. */
export function RsvpButton({ eventId, registered, canRegister, reason }) {
  const { busy, alert, run } = useAction(`/api/events/${eventId}`);
  return (
    <div className={styles.rsvp}>
      {registered ? (
        <button
          type="button"
          className="btn btn-outline btn-block"
          disabled={busy}
          onClick={async () => {
            if (await confirmDialog({ title: "Cancel your registration?", message: "Your seat goes to someone else.", confirmLabel: "Cancel registration", cancelLabel: "Keep my seat", tone: "danger" })) run({ action: "cancel" });
          }}
        >
          {busy ? "Cancelling…" : "Cancel registration"}
        </button>
      ) : canRegister ? (
        <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={() => run({ action: "register" }, "You're registered.")}>
          {busy ? "Registering…" : "Register"}
        </button>
      ) : (
        <p className={styles.note}>{reason}</p>
      )}
      <FormAlert alert={alert} />
    </div>
  );
}

/** Organizer: publish / cancel. */
export function EventStatusActions({ eventId, status }) {
  const { busy, alert, run } = useAction(`/api/organizer/events/${eventId}`);
  return (
    <div className={styles.rsvp}>
      <div className={styles.inline}>
        {status === "draft" ? (
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={async () => (await confirmDialog({ title: "Publish this event?", message: "Students can register once it's published.", confirmLabel: "Publish" })) && run({ action: "publish" })}>
            Publish event
          </button>
        ) : null}
        {status !== "cancelled" ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={async () => {
              const reason = await promptDialog({ title: "Cancel this event?", message: "Registered students will see that it's cancelled.", label: "Reason for attendees (optional)", confirmLabel: "Cancel event", cancelLabel: "Keep event", tone: "danger", maxLength: 300 });
              if (reason !== null) run({ action: "cancel", reason: reason.slice(0, 300) });
            }}
          >
            Cancel event
          </button>
        ) : null}
      </div>
      <FormAlert alert={alert} />
    </div>
  );
}
