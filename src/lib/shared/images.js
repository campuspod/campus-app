/** F18 image upload limits, shared by forms (pre-checks) and the server (which re-checks the bytes). */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPE_ERROR = "Use a JPEG, PNG or WebP image.";
export const PHOTO_SIZE_ERROR = "Images must be under 5 MB.";

/** @returns {string|null} an error message, or null when the file looks acceptable */
export function photoFileError(file) {
  if (!file) return "Choose an image to upload.";
  if (!PHOTO_TYPES.includes(file.type)) return PHOTO_TYPE_ERROR;
  if (file.size > PHOTO_MAX_BYTES) return PHOTO_SIZE_ERROR;
  return null;
}
