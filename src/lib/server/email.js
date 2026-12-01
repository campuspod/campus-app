import "server-only";
import nodemailer from "nodemailer";
import { isReady } from "./readiness";

function transport() {
  if (!globalThis.__campuslabMailer) {
    globalThis.__campuslabMailer = nodemailer.createTransport(process.env.SMTP_URL);
  }
  return globalThis.__campuslabMailer;
}

const SUBJECTS = {
  register: "Your verification code",
  reset: "Your password reset code",
};

/**
 * Send a one-time code. The code is never logged.
 * @returns {Promise<boolean>} true when the SMTP server accepted the message.
 */
export async function sendCodeEmail(to, code, purpose) {
  if (!isReady("email")) return false;
  const intro =
    purpose === "reset"
      ? "Use this code to reset your password."
      : "Use this code to verify your college email.";
  try {
    await transport().sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject: SUBJECTS[purpose],
      text: `${intro}\n\n${code}\n\nIt expires in 10 minutes. If you didn't request it, ignore this email.`,
    });
    return true;
  } catch (err) {
    console.error("[email] send failed:", err?.code || err?.name || "Error");
    return false;
  }
}
