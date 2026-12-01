const DATE_TIME = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "21 Nov 2026, 10:24 am" in India time; "—" for missing values. */
export function formatDateTime(iso) {
  if (!iso) return "—";
  return DATE_TIME.format(new Date(iso));
}
