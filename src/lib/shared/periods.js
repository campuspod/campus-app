/** Monthly periods ("YYYY-MM") in India Standard Time (UTC+05:30, no DST). */
const IST_MS = 330 * 60 * 1000;

export function periodOf(date = new Date()) {
  const d = new Date(new Date(date).getTime() + IST_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const isPeriod = (p) => typeof p === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(p);

/** [start, end) as UTC Date objects for the IST calendar month. */
export function periodRange(period) {
  const [y, m] = period.split("-").map(Number);
  return [new Date(Date.UTC(y, m - 1, 1) - IST_MS), new Date(Date.UTC(y, m, 1) - IST_MS)];
}

export function periodLabel(period) {
  const [y, m] = period.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function shiftPeriod(period, delta) {
  const [y, m] = period.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 15));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function recentPeriods(n = 6, from = periodOf()) {
  return Array.from({ length: n }, (_, i) => shiftPeriod(from, -i));
}
