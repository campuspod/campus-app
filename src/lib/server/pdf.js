import "server-only";

/**
 * Minimal, dependency-free PDF writer for the résumé builder. Uses the standard
 * Helvetica fonts (no embedding) with WinAnsi encoding and real text operators,
 * so the text is selectable and searchable. A4, word-wrapped with AFM widths.
 */

// Helvetica / Helvetica-Bold advance widths (per 1000 em) for ASCII 32–126 (Adobe AFM).
const W_REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const W_BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

const WIN_EXTRA = { "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a, "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f };

/** WinAnsi byte for a character, or null when it can't be shown with standard fonts. */
export function winAnsi(ch) {
  const c = ch.codePointAt(0);
  if (c >= 32 && c <= 126) return c;
  if (c >= 0xa0 && c <= 0xff) return c;
  return WIN_EXTRA[ch] ?? null;
}

/** Characters in `text` the PDF will show as "?" (for a warning before download). */
export function unsupportedChars(text) {
  return [...new Set([...String(text || "")].filter((ch) => ch !== "\n" && winAnsi(ch) === null))];
}

function width(text, bold, size) {
  const table = bold ? W_BOLD : W_REG;
  let w = 0;
  for (const ch of text) {
    const b = winAnsi(ch) ?? 63;
    w += b >= 32 && b <= 126 ? table[b - 32] : b === 0x95 ? 350 : 556;
  }
  return (w * size) / 1000;
}

function wrap(text, bold, size, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (width(next, bold, size) <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const hex = (text) =>
  [...text]
    .map((ch) => (winAnsi(ch) ?? 63).toString(16).padStart(2, "0"))
    .join("");

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 50;

/**
 * Lay out blocks into pages. Block: {text, bold?, size?, indent?, gap?, rule?, bullet?}.
 * @returns {Buffer}
 */
export function renderPdf(blocks, { title = "Resume" } = {}) {
  const maxW = PAGE_W - MARGIN * 2;
  const pages = [[]];
  let y = PAGE_H - MARGIN;
  const ops = () => pages.at(-1);
  for (const b of blocks) {
    const size = b.size || 10.5;
    const lead = size * 1.35;
    const indent = b.indent || 0;
    y -= b.gap || 0;
    const lines = b.text ? wrap(b.text, b.bold, size, maxW - indent - (b.bullet ? 12 : 0)) : [];
    const needed = lines.length * lead + (b.rule ? 6 : 0);
    if (y - needed < MARGIN && ops().length) {
      pages.push([]);
      y = PAGE_H - MARGIN;
    }
    lines.forEach((line, i) => {
      y -= lead;
      const x = MARGIN + indent + (b.bullet ? 12 : 0);
      if (b.bullet && i === 0) ops().push(`BT /F1 ${size} Tf ${(MARGIN + indent + 2).toFixed(2)} ${y.toFixed(2)} Td <95> Tj ET`);
      ops().push(`BT /${b.bold ? "F2" : "F1"} ${size} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td <${hex(line)}> Tj ET`);
    });
    if (b.rule) {
      y -= 4;
      ops().push(`0.6 w 0.45 0.12 0.2 RG ${MARGIN} ${y.toFixed(2)} m ${(PAGE_W - MARGIN).toFixed(2)} ${y.toFixed(2)} l S`);
      y -= 2;
    }
  }

  // Objects: 1 catalog, 2 pages, 3 F1, 4 F2, 5 info, then (page, content) pairs.
  const objs = [];
  const pageIds = pages.map((_, i) => 6 + i * 2);
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objs[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  objs[5] = `<< /Title <${hex(title)}> /Producer (Campus Pod) >>`;
  pages.forEach((p, i) => {
    const stream = p.join("\n");
    objs[pageIds[i]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageIds[i] + 1} 0 R >>`;
    objs[pageIds[i] + 1] = `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`;
  });
  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const offsets = [];
  for (let i = 1; i < objs.length; i++) {
    offsets[i] = Buffer.byteLength(out, "latin1");
    out += `${i} 0 obj\n${objs[i]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objs.length; i++) out += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();

/** Résumé draft content → PDF blocks (straightforward, single column, ATS-friendly). */
export function resumePdf(c) {
  const blocks = [];
  const heading = (t) => blocks.push({ text: t.toUpperCase(), bold: true, size: 11, gap: 10, rule: true });
  if (clean(c.contact.name)) blocks.push({ text: clean(c.contact.name), bold: true, size: 18 });
  const contact = [c.contact.email, c.contact.phone, c.contact.location, c.contact.links].map(clean).filter(Boolean).join("  |  ");
  if (contact) blocks.push({ text: contact, size: 9.5, gap: 2 });
  if (clean(c.summary)) {
    heading("Summary");
    blocks.push({ text: clean(c.summary), gap: 2 });
  }
  if (c.skills.length) {
    heading("Skills");
    blocks.push({ text: c.skills.map(clean).filter(Boolean).join(", "), gap: 2 });
  }
  if (c.education.length) {
    heading("Education");
    for (const e of c.education) {
      blocks.push({ text: [clean(e.school), clean(e.degree)].filter(Boolean).join(" — ") + (clean(e.dates) ? ` (${clean(e.dates)})` : ""), bold: true, gap: 3 });
      if (clean(e.details)) blocks.push({ text: clean(e.details) });
    }
  }
  for (const [label, items, titleOf] of [
    ["Experience", c.experience, (x) => [clean(x.title), clean(x.org)].filter(Boolean).join(" — ") + (clean(x.dates) ? ` (${clean(x.dates)})` : "")],
    ["Projects", c.projects, (p) => [clean(p.name), clean(p.tech)].filter(Boolean).join(" — ") + (clean(p.link) ? ` (${clean(p.link)})` : "")],
  ]) {
    if (!items.length) continue;
    heading(label);
    for (const item of items) {
      const t = titleOf(item);
      if (t) blocks.push({ text: t, bold: true, gap: 3 });
      for (const b of item.bullets.map(clean).filter(Boolean)) blocks.push({ text: b, bullet: true, indent: 4 });
    }
  }
  return renderPdf(blocks, { title: clean(c.contact.name) ? `${clean(c.contact.name)} - Resume` : "Resume" });
}
