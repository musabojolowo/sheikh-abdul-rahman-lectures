// Header sign-in button and admin link visibility.

import { watchAuth, signOutUser } from "../firebase/auth.js";
import { isConfigured, FIREBASE_CONFIG } from "../../config.js";
import { showToast } from "./toast.js";

export function initAuthControls() {
  const button = document.getElementById("auth-button");
  const adminLinks = document.querySelectorAll(".admin-link");
  if (!button) return;

  if (!isConfigured(FIREBASE_CONFIG)) {
    button.disabled = true;
    button.title = "Firebase is not configured yet";
    return;
  }

  let currentUser = null;

  watchAuth((user, { isAdmin }) => {
    currentUser = user;
    button.textContent = user ? "Sign out" : "Sign in";
    adminLinks.forEach((link) => {
      link.hidden = !isAdmin;
    });
  });

  button.addEventListener("click", async () => {
    if (currentUser) {
      await signOutUser();
      showToast("You have been signed out.", "success");
    } else {
      window.location.href = "admin.html";
    }
  });
}
