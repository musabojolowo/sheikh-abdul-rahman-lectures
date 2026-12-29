// Validation rules for upload requests. Clients never choose object paths.

export const ALLOWED_CONTENT_TYPES = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "video/mp4": "mp4",
  "application/pdf": "pdf",
};

export const LIMITS = {
  // R2 requires parts other than the last to be at least 5 MiB.
  MIN_PART_BYTES: 5 * 1024 * 1024,
  MAX_PART_BYTES: 64 * 1024 * 1024,
  MAX_PARTS: 10000,
  MAX_PART_NUMBER: 10000,
  MAX_FILE_NAME_LENGTH: 180,
};

export function sanitizeFileName(name) {
  if (typeof name !== "string") return null;
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._-]+/, "")
    .slice(0, LIMITS.MAX_FILE_NAME_LENGTH);
  return cleaned || null;
}

export function isSafeObjectKey(key) {
  return (
    typeof key === "string" &&
    key.startsWith("lectures/") &&
    key.length <= 512 &&
    !key.includes("..") &&
    !key.includes("\\") &&
    /^[\w\-./]+$/.test(key)
  );
}

export function parsePartNumber(value) {
  const n = Number.parseInt(value, 10);
  if (!Number.isInteger(n) || n < 1 || n > LIMITS.MAX_PART_NUMBER) return null;
  return n;
}
