// Authentication helpers. Admin status comes from the `admin` custom claim.

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirebase } from "./firebase-init.js";

/**
 * Calls back with (user, { isAdmin }) whenever sign-in state changes.
 * Returns an unsubscribe function.
 */
export function watchAuth(callback) {
  const firebase = getFirebase();
  if (!firebase) {
    callback(null, { isAdmin: false });
    return () => {};
  }

  return onAuthStateChanged(firebase.auth, async (user) => {
    if (!user) {
      callback(null, { isAdmin: false });
      return;
    }
    // Force refresh is not needed here; claims refresh within an hour or on sign-in.
    const result = await user.getIdTokenResult();
    callback(user, { isAdmin: result.claims.admin === true });
  });
}

export async function signIn(email, password) {
  const firebase = getFirebase();
  if (!firebase) throw new Error("Firebase is not configured.");
  return signInWithEmailAndPassword(firebase.auth, email, password);
}

export async function signOutUser() {
  const firebase = getFirebase();
  if (!firebase) return;
  await signOut(firebase.auth);
}

export async function getIdToken() {
  const firebase = getFirebase();
  const user = firebase && firebase.auth.currentUser;
  if (!user) throw new Error("You are not signed in.");
  return user.getIdToken();
}
