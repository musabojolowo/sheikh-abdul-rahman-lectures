// Admin page: login gate, then the multipart upload flow.

import { watchAuth, signIn, signOutUser, getIdToken } from "../modules/firebase/auth.js";
import { saveDraftLecture } from "../modules/firebase/database.js";
import { MultipartUploader, validateUploadFile } from "../modules/upload/multipart-uploader.js";
import { showToast } from "../modules/ui/toast.js";
import { isConfigured, FIREBASE_CONFIG, UPLOAD_API_BASE } from "../config.js";

const $ = (id) => document.getElementById(id);

let activeUploader = null;

export async function init() {
  if (!isConfigured(FIREBASE_CONFIG)) {
    $("login-section").hidden = false;
    setLoginError("Firebase is not configured yet. See docs/SETUP.md.");
    return;
  }

  watchAuth((user, { isAdmin }) => {
    $("login-section").hidden = !!user;
    $("denied-section").hidden = !(user && !isAdmin);
    $("upload-section").hidden = !(user && isAdmin);
  });

  $("login-form").addEventListener("submit", onLogin);
  $("denied-signout").addEventListener("click", () => signOutUser());
  $("signout-button").addEventListener("click", () => signOutUser());
  $("upload-form").addEventListener("submit", onUpload);
  $("upload-cancel").addEventListener("click", () => activeUploader?.cancel());
}

async function onLogin(event) {
  event.preventDefault();
  setLoginError("");
  const email = $("login-email").value.trim();
  const password = $("login-password").value;
  if (!email || !password) {
    setLoginError("Enter your email and password.");
    return;
  }
  try {
    await signIn(email, password);
    $("login-password").value = "";
  } catch {
    setLoginError("Sign-in failed. Check your details and try again.");
  }
}

async function onUpload(event) {
  event.preventDefault();
  if (activeUploader) return;

  const title = $("lecture-title").value.trim();
  const file = $("lecture-file").files[0];
  if (!title) {
    showToast("Enter a lecture title.", "error");
    return;
  }

  try {
    validateUploadFile(file);
  } catch (error) {
    showToast(error.message, "error");
    return;
  }
  if (!isConfigured(UPLOAD_API_BASE)) {
    showToast("The upload service is not configured yet.", "error");
    return;
  }

  setUploading(true);
  activeUploader = new MultipartUploader({
    file,
    getToken: getIdToken,
    onProgress: (percent) => {
      $("upload-progress").value = percent;
      $("upload-status").textContent = `Uploading… ${percent}%`;
    },
  });

  try {
    const result = await activeUploader.start();
    await saveDraftLecture({
      title,
      key: result.key,
      size: result.size,
      contentType: file.type,
      date: Date.now(),
    });
    $("upload-status").textContent = "Upload complete. The lecture was saved as a draft.";
    $("upload-form").reset();
    showToast("Upload complete.", "success");
  } catch (error) {
    console.error(error);
    $("upload-status").textContent = "Upload did not finish. Nothing was saved. You can try again.";
    showToast("Upload failed.", "error");
  } finally {
    activeUploader = null;
    setUploading(false);
  }
}

function setUploading(isUploading) {
  $("upload-submit").disabled = isUploading;
  $("upload-cancel").hidden = !isUploading;
  $("upload-progress-wrap").hidden = !isUploading;
  if (isUploading) {
    $("upload-progress").value = 0;
    $("upload-status").textContent = "Starting…";
  }
}

function setLoginError(message) {
  const el = $("login-error");
  el.textContent = message;
  el.hidden = !message;
}
