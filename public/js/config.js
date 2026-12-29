// Public client configuration.
// Replace every REPLACE_WITH_... value with your own project settings.
// Never put service account keys, Worker secrets, or private tokens here.

export const FIREBASE_CONFIG = {
  apiKey: "REPLACE_WITH_FIREBASE_WEB_API_KEY",
  authDomain: "REPLACE_WITH_PROJECT_ID.firebaseapp.com",
  databaseURL: "REPLACE_WITH_DATABASE_URL",
  projectId: "REPLACE_WITH_PROJECT_ID",
  appId: "REPLACE_WITH_APP_ID",
};

// Base URL of the Cloudflare Worker API, without a trailing slash.
export const UPLOAD_API_BASE = "REPLACE_WITH_WORKER_URL";

export const APP_CONFIG = {
  uploadPartSizeBytes: 16 * 1024 * 1024, // R2 requires at least 5 MiB except for the last part
  uploadConcurrency: 3,
  uploadMaxRetries: 4,
  maxUploadBytes: 2 * 1024 * 1024 * 1024,
  maxParts: 10000,
};

export function isConfigured(value) {
  if (typeof value === "string") return !value.includes("REPLACE_WITH_");
  if (value && typeof value === "object") {
    return Object.values(value).every((v) => isConfigured(v));
  }
  return false;
}
