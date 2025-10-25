// js/author.js


import { loadCapsule, saveCapsule, genId, SCHEMA } from "./storage.js";
import { renderLibrary } from "./library.js";

const saveBtn = document.getElementById("saveCapsule");
const cancelBtn = document.getElementById("cancelEdit");

let currentCapsule = null;


// Open Editor

export function openAuthor(id = null) {
  const librarySection = document.getElementById("library-section");
  const authorSection = document.getElementById("author-section");

  if (!librarySection || !authorSection) return;

  librarySection.style.display = "none";
  authorSection.style.display = "block";

  const titleInput = document.getElementById("capTitle");
  const subjectInput = document.getElementById("capSubject");
  const levelInput = document.getElementById("capLevel");
  const flashcardsInput = document.getElementById("capFlashcards");
  const quizInput = document.getElementById("capQuiz");

  if (id) {
    const capsule = loadCapsule(id);
    if (capsule) {
      currentCapsule = capsule;
      titleInput.value = capsule.meta?.title || "";
      subjectInput.value = capsule.meta?.subject || "";
      levelInput.value = capsule.meta?.level || "";


      flashcardsInput.value =
        capsule.flashcards?.length ? JSON.stringify(capsule.flashcards, null, 2) : "";


      quizInput.value =
        capsule.quiz?.length ? JSON.stringify(capsule.quiz, null, 2) : "";
    }
  } else {
    // New capsule
    currentCapsule = {
      id: genId(),
      schema: SCHEMA,
      meta: { title: "", subject: "", level: "" },
      flashcards: [],
      quiz: [],
      updatedAt: new Date().toISOString(),
    };
    titleInput.value = "";
    subjectInput.value = "";
    levelInput.value = "";
    flashcardsInput.value = "";
    quizInput.value = "";
  }
}


// Save Capsule

function handleSave() {
  const title = document.getElementById("capTitle").value.trim();
  const subject = document.getElementById("capSubject").value.trim();
  const level = document.getElementById("capLevel").value.trim();
  const fcText = document.getElementById("capFlashcards").value.trim();
  const quizText = document.getElementById("capQuiz").value.trim();

  if (!title) {
    alert("Please enter a title for the capsule.");
    return;
  }

  // Flashcards parser
  let flashcards = [];
  if (fcText) {
    try {
      flashcards = JSON.parse(fcText);
    } catch {

      flashcards = fcText
        .split("\n")
        .map((line) => {
          const [front, back] = line.split("|");
          return { front: front?.trim() || "", back: back?.trim() || "" };
        })
        .filter((c) => c.front || c.back);
    }
  }

  // Quiz 
  let quiz = [];
  if (quizText) {
    try {
      quiz = JSON.parse(quizText);
    } catch {

      quiz = quizText
        .split("\n")
        .map((line) => {
          const parts = line.split("|");
          if (parts.length < 3) return null;
          const [question, choicesStr, answerStr] = parts;
          const choices = choicesStr.split(",").map((c) => c.trim());
          const answer = Number(answerStr);
          return { question: question.trim(), choices, answer };
        })
        .filter(Boolean);
    }
  }

  // Validation: at least one of flashcards or quiz
  if (flashcards.length === 0 && quiz.length === 0) {
    alert("Please add at least one flashcard or one quiz question.");
    return;
  }

  // Update capsule object
  currentCapsule.meta = { title, subject, level };
  currentCapsule.flashcards = flashcards;
  currentCapsule.quiz = quiz;
  currentCapsule.updatedAt = new Date().toISOString();

  // Save to LocalStorage
  saveCapsule(currentCapsule);

  alert("Capsule saved successfully!");

  // Hide editor and show library
  document.getElementById("author-section").style.display = "none";
  document.getElementById("library-section").style.display = "block";

  renderLibrary();
}


// Cancel Edit

function handleCancel() {
  document.getElementById("author-section").style.display = "none";
  document.getElementById("library-section").style.display = "block";
}


if (saveBtn) saveBtn.addEventListener("click", handleSave);
if (cancelBtn) cancelBtn.addEventListener("click", handleCancel);
