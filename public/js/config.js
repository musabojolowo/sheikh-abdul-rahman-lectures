// Public client configuration.
// The Firebase Web App configuration is public by design. It identifies the
// project but does not grant access: security is enforced by the Realtime
// Database rules and by the admin custom claim.
// Never put service account keys, Worker secrets, or private tokens here.

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBi5SOrjxtCzHsJ_hWrtvWyjFFfU3wQ39o",
  authDomain: "sheikh-abdul-rahman-lectures.firebaseapp.com",
  databaseURL: "https://sheikh-abdul-rahman-lectures-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "sheikh-abdul-rahman-lectures",
  storageBucket: "sheikh-abdul-rahman-lectures.firebasestorage.app",
  messagingSenderId: "658451339946",
  appId: "1:658451339946:web:48dcfc05a732fd72190ed3",
};

// Base URL of the Cloudflare Worker API, without a trailing slash.
// Still a placeholder: Cloudflare is configured in a later step.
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
