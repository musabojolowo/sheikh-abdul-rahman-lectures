// Lecture listing. Renders text only (no innerHTML) to prevent injection.

import { subscribeLectures } from "../modules/firebase/database.js";
import { isConfigured, FIREBASE_CONFIG } from "../config.js";

export async function init() {
  const list = document.getElementById("lecture-list");
  const status = document.getElementById("lecture-status");

  if (!isConfigured(FIREBASE_CONFIG)) {
    status.textContent = "Lectures will appear here once Firebase is configured.";
    return;
  }

  subscribeLectures((lectures) => {
    list.replaceChildren();

    if (lectures.length === 0) {
      status.textContent = "";
      const empty = document.createElement("li");
      empty.className = "empty-state";
      empty.textContent = "No lectures have been published yet.";
      list.appendChild(empty);
      return;
    }

    status.textContent = `${lectures.length} lecture${lectures.length === 1 ? "" : "s"}`;
    for (const lecture of lectures) {
      list.appendChild(renderLectureCard(lecture));
    }
  });
}

function renderLectureCard(lecture) {
  const item = document.createElement("li");
  item.className = "card lecture-card";

  const title = document.createElement("h3");
  title.textContent = lecture.title || "Untitled lecture";

  const meta = document.createElement("p");
  meta.className = "lecture-meta";
  meta.textContent = lecture.date ? new Date(lecture.date).toLocaleDateString() : "";

  item.append(title, meta);
  return item;
}
