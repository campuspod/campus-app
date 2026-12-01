"use client";

const UNAVAILABLE = {
  database: "Saving is unavailable: the platform database isn't connected yet. Your input is kept on this page.",
  auth: "Accounts are unavailable: the platform database isn't connected yet. Your input is kept on this page.",
  email: "We can't send email codes yet: email delivery isn't configured. Your input is kept on this page.",
  images: "Photo uploads aren't configured yet.",
};

/**
 * POST JSON and normalise the outcome for forms.
 * @returns {Promise<{ok:boolean, status:number, data?:any, message?:string, code?:string, fields?:Record<string,string>, tone?:"error"|"info"}>}
 */
export async function postJson(url, body) {
  return send(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

/**
 * Send multipart form data (file uploads) with the same normalised outcome as postJson.
 * @param {string} url @param {FormData|null} form @param {"POST"|"DELETE"} [method]
 */
export async function sendForm(url, form, method = "POST") {
  return send(url, { method, ...(form ? { body: form } : {}) });
}

async function send(url, init) {
  let res;
  try {
    res = await fetch(url, { ...init, credentials: "same-origin" });
  } catch {
    return { ok: false, status: 0, message: "You appear to be offline. Check your connection and try again.", tone: "error" };
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (res.ok) return { ok: true, status: res.status, data };
  const err = data?.error || {};
  if (res.status === 503) {
    return { ok: false, status: 503, code: err.code, message: UNAVAILABLE[err.service] || err.message, tone: "info" };
  }
  return {
    ok: false,
    status: res.status,
    code: err.code,
    message: err.message || "Something went wrong. Please try again.",
    fields: err.fields,
    tone: "error",
  };
}

/** Only allow same-site relative redirects. */
export function safeNext(value, fallback = "/home") {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}
