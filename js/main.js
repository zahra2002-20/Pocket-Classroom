// js/main.js
import { renderLibrary } from "./library.js";
import { openAuthor } from "./author.js";
import { importJSON, initStorage } from "./storage.js";

window.addEventListener("DOMContentLoaded", () => {
  // Initialize storage and render library
  initStorage();
  renderLibrary();


  // New Capsule button

  const btnNew = document.getElementById("btnNew");
  if (btnNew) {
    btnNew.addEventListener("click", () => openAuthor(null));
  }


  // Import JSON button

  const btnImport = document.getElementById("btnImport");
  if (btnImport) {
    btnImport.addEventListener("click", async () => {
      const txt = prompt("Paste JSON here:");
      if (!txt) return;
      try {
        await importJSON(txt);
        renderLibrary();
        alert("Import successful!");
      } catch (err) {
        alert("Import error: " + err.message);
      }
    });
  }


  // Delegated library buttons

  const capsuleList = document.getElementById("capsuleList");
  capsuleList?.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const id = btn.dataset.id;
    if (!id) return;

    if (btn.classList.contains("btn-edit")) {
      openAuthor(id);
    } else if (btn.classList.contains("btn-learn")) {
      import("./learn.js")
        .then((m) => m.openLearn(id))
        .catch((err) => console.error(err));
    } else if (btn.classList.contains("btn-delete")) {
      if (confirm("Delete this capsule?")) {
        import("./storage.js")
          .then(({ deleteCapsule }) => {
            deleteCapsule(id);
            renderLibrary();
          })
          .catch((err) => console.error(err));
      }
    }
  });
});
