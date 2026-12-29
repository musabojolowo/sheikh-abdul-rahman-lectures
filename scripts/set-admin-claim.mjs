// One-off helper: grants the `admin: true` custom claim to a Firebase user.
// Requires firebase-admin (npm install firebase-admin) and the environment
// variable GOOGLE_APPLICATION_CREDENTIALS pointing to a service account file
// stored OUTSIDE this repository.
//
// Usage: node scripts/set-admin-claim.mjs user@example.com

import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const email = process.argv[2];
if (!email) {
  console.error("Usage: node scripts/set-admin-claim.mjs <email>");
  process.exit(1);
}
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error("Set GOOGLE_APPLICATION_CREDENTIALS to your service account file path.");
  process.exit(1);
}

initializeApp({ credential: applicationDefault() });

const auth = getAuth();
const user = await auth.getUserByEmail(email);
const existing = user.customClaims || {};
await auth.setCustomUserClaims(user.uid, { ...existing, admin: true });
console.log(`Admin claim set for ${email}. The user must sign out and sign in again.`);
