"use client";

/**
 * In-app popups that replace the browser's alert / confirm / prompt boxes.
 * Each call returns a Promise; <DialogHost /> (mounted once in the root layout)
 * renders the popup. One popup at a time; later calls wait in a queue.
 */

let listener = null;
const queue = [];

function open(request) {
  return new Promise((resolve) => {
    queue.push({ ...request, resolve });
    if (queue.length === 1) listener?.(queue[0]);
  });
}

/** Called by DialogHost when the current popup closes. */
export function settleDialog(value) {
  const current = queue.shift();
  current?.resolve(value);
  listener?.(queue[0] || null);
}

export function subscribeDialogs(fn) {
  listener = fn;
  fn(queue[0] || null);
  return () => {
    if (listener === fn) listener = null;
  };
}

/**
 * Ask the user to confirm. Resolves true / false.
 * @param {string|{title?:string, message:string, confirmLabel?:string, cancelLabel?:string, tone?:"danger"|"default"}} opts
 */
export function confirmDialog(opts) {
  const o = typeof opts === "string" ? { message: opts } : opts;
  return open({ kind: "confirm", title: o.title || "Are you sure?", message: o.message, confirmLabel: o.confirmLabel || "Confirm", cancelLabel: o.cancelLabel || "Cancel", tone: o.tone || "default" });
}

/** Show a message. Resolves when dismissed. */
export function alertDialog(opts) {
  const o = typeof opts === "string" ? { message: opts } : opts;
  return open({ kind: "alert", title: o.title || "Something went wrong", message: o.message, confirmLabel: o.confirmLabel || "OK", tone: o.tone || "default" });
}

/** Ask for a short text. Resolves the text, or null if cancelled. */
export function promptDialog(opts) {
  const o = typeof opts === "string" ? { message: opts } : opts;
  return open({
    kind: "prompt",
    title: o.title || "Add a note",
    message: o.message,
    label: o.label || "Your answer",
    defaultValue: o.defaultValue || "",
    maxLength: o.maxLength || 300,
    confirmLabel: o.confirmLabel || "OK",
    cancelLabel: o.cancelLabel || "Cancel",
    tone: o.tone || "default",
  });
}
