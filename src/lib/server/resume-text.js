import "server-only";

/** Max upload size (MB), configurable with RESUME_MAX_MB (1–10). */
export function resumeMaxBytes() {
  const mb = Number(process.env.RESUME_MAX_MB || 5);
  return Math.min(10, Math.max(1, Number.isFinite(mb) ? mb : 5)) * 1024 * 1024;
}

export const TEXT_CAP = 60_000;

export class ResumeFileError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Detect the real file type from its bytes (never trust the name or MIME header). */
export function detectType(buf) {
  if (buf.length >= 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
    // DOCX is a zip whose entries include word/document.xml (names are stored uncompressed).
    if (buf.includes(Buffer.from("word/document.xml"))) return "docx";
    return "zip";
  }
  return null;
}

const UNREADABLE =
  "We couldn't read text from this file. If it's a scan or an image, export your résumé from Word, Google Docs or Canva as a text-based PDF or as DOCX, then upload that.";

/** Extract plain text in memory; the file itself is never written anywhere. */
export async function extractText(buf, type) {
  let text = "";
  try {
    if (type === "pdf") {
      const { extractText: pdfText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(buf));
      const result = await pdfText(pdf, { mergePages: false });
      text = (Array.isArray(result.text) ? result.text : [result.text]).join("\n");
    } else if (type === "docx") {
      const mammoth = (await import("mammoth")).default;
      const result = await mammoth.extractRawText({ buffer: buf });
      text = result.value || "";
    } else {
      throw new ResumeFileError(415, "unsupported_type", "Upload a PDF or DOCX file.");
    }
  } catch (err) {
    if (err instanceof ResumeFileError) throw err;
    throw new ResumeFileError(422, "unreadable", UNREADABLE);
  }
  const clean = text.replace(/\u0000/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  // A scanned PDF yields almost no characters.
  if (clean.replace(/\s/g, "").length < 80) throw new ResumeFileError(422, "unreadable", UNREADABLE);
  return clean.slice(0, TEXT_CAP);
}
