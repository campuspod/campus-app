import "server-only";
import { createHash } from "node:crypto";

/**
 * Cloudinary image storage (F18). Server-only: the API secret never leaves this
 * module and is never logged. Uploads are signed server-side.
 */

const API = "https://api.cloudinary.com/v1_1";
const DELIVERY = "https://res.cloudinary.com";
const TIMEOUT_MS = 20_000;
const SAFE_NAME = /^[a-z0-9_-]+$/i;

/** @returns {{apiKey:string, apiSecret:string, cloudName:string} | null} */
export function cloudinaryConfig(raw = process.env.CLOUDINARY_URL) {
  if (!raw) return null;
  let url;
  try {
    url = new URL(String(raw).trim());
  } catch {
    return null;
  }
  if (url.protocol !== "cloudinary:") return null;
  const apiKey = decodeURIComponent(url.username);
  const apiSecret = decodeURIComponent(url.password);
  const cloudName = url.hostname;
  if (!apiKey || !apiSecret || !cloudName || !SAFE_NAME.test(cloudName)) return null;
  return { apiKey, apiSecret, cloudName };
}

/** Cloudinary request signature: sorted `k=v&…` + secret, SHA-1 hex. */
export function signParams(params, secret) {
  const base = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

export class UploadProviderError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function signedPost(cfg, path, params, file) {
  const timestamp = Math.floor(Date.now() / 1000);
  // Only send what is signed: empty/undefined params are dropped from both.
  const signed = Object.fromEntries(Object.entries({ ...params, timestamp }).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  const form = new FormData();
  for (const [k, v] of Object.entries(signed)) form.append(k, String(v));
  form.append("api_key", cfg.apiKey);
  form.append("signature", signParams(signed, cfg.apiSecret));
  if (file) form.append("file", file);
  let res;
  try {
    res = await fetch(`${API}/${cfg.cloudName}/${path}`, { method: "POST", body: form, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    console.error("[cloudinary] request failed:", err?.name || "Error");
    throw new UploadProviderError(502, "upload_failed", "The photo couldn't be uploaded. Please try again.");
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    console.error("[cloudinary] provider status:", res.status);
    // 400 from Cloudinary means it couldn't read the image itself.
    if (res.status === 400) throw new UploadProviderError(400, "invalid_upload", "That image couldn't be read. Try a different JPEG, PNG or WebP file.");
    throw new UploadProviderError(502, "upload_failed", "The photo couldn't be uploaded. Please try again.");
  }
  return data;
}

/**
 * Upload image bytes. Stored originals are capped at 1600 px on the long side.
 * @returns {Promise<{cloud:string, publicId:string, version:number, width:number, height:number}>}
 */
export async function uploadImage(bytes, { publicId, overwrite = false, mime = "application/octet-stream" }, cfg = cloudinaryConfig()) {
  if (!cfg) throw new UploadProviderError(503, "service_unavailable", "Photo uploads aren't configured yet.");
  const params = {
    public_id: publicId,
    overwrite: overwrite ? "true" : "false",
    invalidate: overwrite ? "true" : undefined,
    transformation: "c_limit,h_1600,w_1600",
  };
  const data = await signedPost(cfg, "image/upload", params, new Blob([bytes], { type: mime }));
  if (!data?.public_id || !data?.version) throw new UploadProviderError(502, "upload_failed", "The photo couldn't be uploaded. Please try again.");
  return { cloud: cfg.cloudName, publicId: data.public_id, version: Number(data.version), width: Number(data.width) || 0, height: Number(data.height) || 0 };
}

/** Best-effort delete of one of our own assets. Never throws. */
export async function destroyImage(publicId, cfg = cloudinaryConfig()) {
  if (!cfg || !publicId) return false;
  try {
    await signedPost(cfg, "image/destroy", { public_id: publicId, invalidate: "true" });
    return true;
  } catch {
    return false;
  }
}

/** Delivery URL for a stored asset. Every URL we hand out is a re-encoded derivative (no EXIF/GPS). */
export function deliveryUrl({ cloud, publicId, version }, transform) {
  const t = ["f_auto", "q_auto", transform].filter(Boolean).join(",");
  return `${DELIVERY}/${cloud}/image/upload/${t}/v${version}/${publicId}`;
}

export const AVATAR_TRANSFORM = "c_fill,g_face,w_320,h_320";
export const POST_TRANSFORM = "c_limit,w_1200";
