/**
 * F28 small-cell suppression for cohort aggregates (MVP Kit: default < 10).
 * Primary: 1..min-1 → "<10". Complementary: if exactly one cell in the group is hidden, also hide the
 * smallest other non-zero cell, so the hidden value can't be recovered from a known total.
 * @param {Record<string, number>} cells
 * @returns {Record<string, number|string>}
 */
export function suppress(cells, min = 10) {
  const out = { ...cells };
  const hidden = Object.keys(cells).filter((k) => cells[k] > 0 && cells[k] < min);
  for (const k of hidden) out[k] = `<${min}`;
  if (hidden.length === 1) {
    const other = Object.keys(cells)
      .filter((k) => !hidden.includes(k) && cells[k] > 0)
      .sort((a, b) => cells[a] - cells[b])[0];
    if (other) out[other] = "suppressed";
  }
  return out;
}

/** A single count on its own. */
export const suppressOne = (n, min = 10) => (n > 0 && n < min ? `<${min}` : n);
