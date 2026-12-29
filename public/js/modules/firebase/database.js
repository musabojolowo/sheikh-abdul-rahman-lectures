// Realtime Database access for lectures and drafts.

import {
  onValue,
  push,
  ref,
  serverTimestamp,
  set,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getFirebase } from "./firebase-init.js";

/**
 * Subscribes to published lectures. Calls back with an array sorted newest first.
 * Returns an unsubscribe function, or null when Firebase is not configured.
 */
export function subscribeLectures(callback) {
  const firebase = getFirebase();
  if (!firebase) return null;

  const lecturesRef = ref(firebase.db, "lectures");
  return onValue(lecturesRef, (snapshot) => {
    const lectures = [];
    snapshot.forEach((child) => {
      lectures.push({ id: child.key, ...child.val() });
    });
    lectures.sort((a, b) => (b.date || 0) - (a.date || 0));
    callback(lectures);
  });
}

/** Saves a new draft lecture record (admin only). Returns the new draft id. */
export async function saveDraftLecture(data) {
  const firebase = getFirebase();
  if (!firebase) throw new Error("Firebase is not configured.");

  const draftRef = push(ref(firebase.db, "drafts"));
  await set(draftRef, { ...data, createdAt: serverTimestamp() });
  return draftRef.key;
}
