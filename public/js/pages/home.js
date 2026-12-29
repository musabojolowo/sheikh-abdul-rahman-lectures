// Home page: shows a setup notice until Firebase is configured.

import { isConfigured, FIREBASE_CONFIG } from "../config.js";

export async function init() {
  const notice = document.getElementById("setup-notice");
  if (notice) {
    notice.hidden = isConfigured(FIREBASE_CONFIG);
  }
}
