// Initialises Firebase once. Returns null until real configuration is supplied,
// so the site still loads during early development.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { FIREBASE_CONFIG, isConfigured } from "../../config.js";

let instances = null;

export function getFirebase() {
  if (instances) return instances;
  if (!isConfigured(FIREBASE_CONFIG)) return null;

  const app = initializeApp(FIREBASE_CONFIG);
  instances = {
    app,
    auth: getAuth(app),
    db: getDatabase(app),
  };
  return instances;
}
