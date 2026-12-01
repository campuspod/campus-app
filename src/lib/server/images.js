import "server-only";

/** Image upload checks (F18). The type comes from the bytes, never the file name. */

import { PHOTO_MAX_BYTES, PHOTO_SIZE_ERROR, PHOTO_TYPE_ERROR } from "@/lib/shared/images";

export const IMAGE_MAX_BYTES = PHOTO_MAX_BYTES;
const FORM_SLACK = 64 * 1024;

export class ImageError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const TYPE_ERROR = PHOTO_TYPE_ERROR;
const SIZE_ERROR = PHOTO_SIZE_ERROR;

/** @returns {"image/jpeg"|"image/png"|"image/webp"|null} */
export function sniffImage(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((b, i) => bytes[i] === b)) return "image/png";
  const ascii = (from, to) => String.fromCharCode(...bytes.subarray(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Checks one image's bytes. @returns {string} the sniffed MIME type */
export function checkImageBytes(bytes) {
  if (!bytes?.length) throw new ImageError(400, "invalid_upload", "Choose an image to upload.");
  if (bytes.length > IMAGE_MAX_BYTES) throw new ImageError(413, "too_large", SIZE_ERROR);
  const mime = sniffImage(bytes);
  if (!mime) throw new ImageError(415, "unsupported_type", TYPE_ERROR);
  return mime;
}

/**
 * Read a multipart request with one image in field "file".
 * @returns {Promise<{bytes:Buffer, mime:string, form:FormData}>}
 */
export async function readImageUpload(request) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > IMAGE_MAX_BYTES + FORM_SLACK) throw new ImageError(413, "too_large", SIZE_ERROR);
  const type = request.headers.get("content-type") || "";
  if (!type.includes("multipart/form-data")) throw new ImageError(400, "invalid_upload", "Upload one image file.");
  let form;
  try {
    form = await request.formData();
  } catch {
    throw new ImageError(400, "invalid_upload", "Upload one image file.");
  }
  const file = form.get("file");
  if (!file || typeof file === "string") throw new ImageError(400, "invalid_upload", "Choose an image to upload.");
  if (file.size > IMAGE_MAX_BYTES) throw new ImageError(413, "too_large", SIZE_ERROR);
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = checkImageBytes(bytes);
  return { bytes, mime, form };
}
