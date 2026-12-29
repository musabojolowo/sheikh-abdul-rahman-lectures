// Header controls for the admin session.
//
// Visitors see no sign-in control. The Admin link and the Sign out button
// appear only after an account signs in. The Admin link also requires the
// admin custom claim. Admins sign in by opening admin.html directly, which is
// not linked from the public site.

import { watchAuth, signOutUser } from "../firebase/auth.js";
import { showToast } from "./toast.js";

export function initAuthControls() {
  const button = document.getElementById("auth-button");
  const adminLinks = document.querySelectorAll(".admin-link");
  if (!button) return;

  // Hidden until the auth state says otherwise.
  button.hidden = true;
  adminLinks.forEach((link) => {
    link.hidden = true;
  });

  let signedIn = false;

  watchAuth((user, { isAdmin }) => {
    signedIn = !!user;
    button.hidden = !user;
    adminLinks.forEach((link) => {
      link.hidden = !isAdmin;
    });
  });

  button.addEventListener("click", async () => {
    if (!signedIn) return;
    try {
      await signOutUser();
      showToast("You have been signed out.", "success");
    } catch (error) {
      console.error(error);
      showToast("Could not sign out. Please try again.", "error");
    }
  });
}
