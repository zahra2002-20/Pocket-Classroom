// js/library.js
import { loadIndex, deleteCapsule, exportCapsuleJSON } from "./storage.js";
import { openAuthor } from "./author.js"; 

export function renderLibrary() {
  const container = document.getElementById("capsuleList");
  if (!container) {
    console.error("renderLibrary: capsuleList element not found (id='capsuleList')");
    return;
  }

  const list = loadIndex() || [];
  container.innerHTML = "";

  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-message text-center">
        <p>No capsules yet. Click <strong>New Capsule</strong> to create one!</p>
      </div>`;
    return;
  }

  list.forEach((c) => {
    const div = document.createElement("div");
    div.className = "capsule-card card mb-2 p-2";
    div.innerHTML = `
      <h5>${c.title || "(Untitled)"}</h5>
      <p>${c.subject || "No subject"} • ${c.level || "Unspecified"}</p>
      <p class="text-muted small">Last updated: ${c.updatedAt ? new Date(c.updatedAt).toLocaleString() : ""
      }</p>
      <div class="btn-group">
        <button class="btn btn-sm btn-primary btn-learn" data-id="${c.id}">Learn</button>
        <button class="btn btn-sm btn-warning btn-edit" data-id="${c.id}">Edit</button>
        <button class="btn btn-sm btn-outline-success btn-export" data-id="${c.id}">Export</button>
        <button class="btn btn-sm btn-outline-danger btn-delete" data-id="${c.id}">Delete</button>
      </div>
    `;
    container.appendChild(div);
  });

  attachButtonEvents();
}

function attachButtonEvents() {
  // Edit button
  document.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      if (!id) return console.warn("edit button without data-id");
      openAuthor(id);
    });
  });

  // Delete button
  document.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      if (!id) return;
      if (confirm("Delete this capsule?")) {
        deleteCapsule(id);
        renderLibrary();
      }
    });
  });

  // Export button
  document.querySelectorAll(".btn-export").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      const json = exportCapsuleJSON(id);
      if (json) {
        const blob = new Blob([json], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${id}.json`;
        a.click();
      }
    });
  });

  // Learn button 
  document.querySelectorAll(".btn-learn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      if (!id) return console.warn("learn button without data-id");

      import("./learn.js")
        .then((module) => module.openLearn(id))
        .catch((err) => console.error("Failed to open Learn view:", err));
    });
  });
}
