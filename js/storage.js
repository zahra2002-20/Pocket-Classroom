// js/storage.js

const SCHEMA = "pocket-classroom-v1";

function genId() {
  return (
    "pc_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2, 8)
  );
}

function timeAgo(iso) {
  if (!iso) return "";
  const d = new Date(iso).getTime();
  const diff = Date.now() - d;
  const s = Math.floor(diff / 1000);
  if (s < 60) return s + "s ago";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "m ago";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h ago";
  const day = Math.floor(h / 24);
  return day + "d ago";
}


// LocalStorage helpers & keys

const LS_INDEX = "pc_capsules_index";
function capsuleKey(id) {
  return `pc_capsule_${id}`;
}
function progressKey(id) {
  return `pc_progress_${id}`;
}

function safeParse(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}


// Storage API

function initStorage() {
  if (!localStorage.getItem(LS_INDEX))
    localStorage.setItem(LS_INDEX, JSON.stringify([]));
}

function loadIndex() {
  const raw = localStorage.getItem(LS_INDEX);
  return safeParse(raw) || [];
}
function saveIndex(arr) {
  localStorage.setItem(LS_INDEX, JSON.stringify(arr));
}

function loadCapsule(id) {
  return safeParse(localStorage.getItem(capsuleKey(id)));
}

function saveCapsule(idOrObj, maybeObj) {

  let id, obj;
  if (typeof idOrObj === "string") {
    id = idOrObj;
    obj = maybeObj;
  } else {
    obj = idOrObj;
    id = obj && obj.id;
  }
  if (!id || !obj) return;
  localStorage.setItem(capsuleKey(id), JSON.stringify(obj));
  // update index
  const idx = loadIndex();
  const found = idx.find((i) => i.id === id);
  const meta = {
    id,
    title: obj.meta?.title || "",
    subject: obj.meta?.subject || "",
    level: obj.meta?.level || "",
    updatedAt: obj.updatedAt || new Date().toISOString(),
  };
  if (found) {
    found.title = meta.title;
    found.subject = meta.subject;
    found.level = meta.level;
    found.updatedAt = meta.updatedAt;
  } else {
    idx.push(meta);
  }
  saveIndex(idx);
}

function deleteCapsule(id) {
  localStorage.removeItem(capsuleKey(id));
  localStorage.removeItem(progressKey(id));
  const idx = loadIndex().filter((i) => i.id !== id);
  saveIndex(idx);
}

// Progress
function loadProgress(id) {
  return (
    safeParse(localStorage.getItem(progressKey(id))) || {
      bestScore: 0,
      knownFlashcards: [],
    }
  );
}
function saveProgress(id, data) {
  localStorage.setItem(progressKey(id), JSON.stringify(data));
}

// Export / Import helpers
function exportCapsuleJSON(id) {
  const cap = loadCapsule(id);
  if (!cap) return null;
  return JSON.stringify(cap, null, 2);
}
function importJSON(text) {
  const doc = safeParse(text);
  if (!doc) throw new Error("Invalid JSON");
  if (!doc.schema || String(doc.schema).indexOf("pocket-classroom") !== 0)
    throw new Error("Schema mismatch");
  if (!doc.meta || !doc.meta.title) throw new Error("Missing title");
  // new id to avoid collision
  const newId = genId();
  doc.id = newId;
  doc.updatedAt = new Date().toISOString();
  localStorage.setItem(capsuleKey(newId), JSON.stringify(doc));
  const idx = loadIndex();
  idx.push({
    id: newId,
    title: doc.meta.title,
    subject: doc.meta.subject,
    level: doc.meta.level,
    updatedAt: doc.updatedAt,
  });
  saveIndex(idx);
  return newId;
}


// Exports 
export {
  initStorage,
  loadIndex,
  saveIndex,
  loadCapsule,
  saveCapsule,
  deleteCapsule,
  loadProgress,
  saveProgress,
  exportCapsuleJSON,
  importJSON,
  genId,
  SCHEMA,
  timeAgo,
};
