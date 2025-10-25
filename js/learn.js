// js/learn.js
import { loadCapsule, loadProgress, saveProgress } from "./storage.js";

let currentId = null;
let fcState = { index: 0, flipped: false };
let quizState = { qIndex: 0, correct: 0 };

export function openLearn(id) {
  currentId = id;

  const section = document.getElementById("learnSection");
  if (!section) return console.error("learnSection not found");

  // Hide other sections
  ["librarySection", "authorSection"].forEach((s) => {
    const el = document.getElementById(s);
    if (el) el.style.display = "none";
  });
  section.style.display = "block";

  renderLearnView();
}

function renderLearnView() {
  const section = document.getElementById("learnSection");
  const capsule = loadCapsule(currentId);
  if (!capsule) return alert("Capsule not found");

  section.innerHTML = `
    <h3>${capsule.meta.title}</h3>
    <h6 class="text-muted">${capsule.meta.subject || ""} • ${capsule.meta.level || ""}</h6>
    <hr>
    <ul class="nav nav-tabs mb-3" id="learnTabs">
      <li class="nav-item"><a class="nav-link active" data-tab="notes">Notes</a></li>
      <li class="nav-item"><a class="nav-link" data-tab="flashcards">Flashcards</a></li>
      <li class="nav-item"><a class="nav-link" data-tab="quiz">Quiz</a></li>
    </ul>

    <div id="tabNotes" class="tab-pane">
      <ol>${(capsule.notes || []).map((n) => `<li>${n}</li>`).join("")}</ol>
    </div>

    <div id="tabFlashcards" class="tab-pane" style="display:none">
      <div class="row">
        <div class="col-md-6">
          <div class="fc-frame border p-3 mb-2">
            <div id="fcInner" class="fc-inner">
              <div class="fc-face fc-front"></div>
              <div class="fc-face fc-back"></div>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="mb-2">
            <button id="fcPrev" class="btn btn-sm btn-outline-light">Prev</button>
            <button id="fcNext" class="btn btn-sm btn-outline-light">Next</button>
            <button id="fcFlip" class="btn btn-sm btn-secondary">Flip</button>
            <button id="fcKnown" class="btn btn-sm btn-success">Known</button>
            <button id="fcUnknown" class="btn btn-sm btn-warning">Unknown</button>
          </div>
          <div id="fcCounters" class="text-muted small"></div>
        </div>
      </div>
    </div>

    <div id="tabQuiz" class="tab-pane" style="display:none">
      <div id="quizArea"></div>
    </div>

    <button id="backBtn" class="btn btn-secondary mt-3">Back</button>
  `;

  // Event listeners
  section.querySelector("#learnTabs").addEventListener("click", (e) => {
    if (e.target.dataset.tab) switchTab(e.target.dataset.tab);
  });

  const backBtn = section.querySelector("#backBtn");
  if (backBtn) {
    backBtn.onclick = () => {
      const lib = document.getElementById("librarySection");
      if (lib) lib.style.display = "block";
      section.style.display = "none";
    };
  }

  setupFlashcards(capsule);
  setupQuiz(capsule);
}

// Tab switch
function switchTab(tab) {
  document.querySelectorAll("#learnTabs .nav-link").forEach((el) => el.classList.remove("active"));
  const tabEl = document.querySelector(`#learnTabs .nav-link[data-tab="${tab}"]`);
  if (tabEl) tabEl.classList.add("active");

  ["tabNotes", "tabFlashcards", "tabQuiz"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === `tab${tab.charAt(0).toUpperCase() + tab.slice(1)}` ? "" : "none";
  });

  if (tab === "flashcards") renderFlashcard();
  if (tab === "quiz") startQuiz();
}

/*  Flashcards  */
function setupFlashcards(capsule) {
  fcState = { index: 0, flipped: false };

  const btnPrev = document.getElementById("fcPrev");
  const btnNext = document.getElementById("fcNext");
  const btnFlip = document.getElementById("fcFlip");
  const btnKnown = document.getElementById("fcKnown");
  const btnUnknown = document.getElementById("fcUnknown");

  if (!btnPrev || !btnNext || !btnFlip || !btnKnown || !btnUnknown) return;

  btnPrev.onclick = () => changeCard(-1, capsule);
  btnNext.onclick = () => changeCard(1, capsule);
  btnFlip.onclick = () => flipCard();
  btnKnown.onclick = () => markKnown(true);
  btnUnknown.onclick = () => markKnown(false);

  renderFlashcard(capsule);
}

function changeCard(dir, capsule) {
  const cards = capsule.flashcards || [];
  fcState.index = Math.max(0, Math.min(cards.length - 1, fcState.index + dir));
  fcState.flipped = false;
  renderFlashcard(capsule);
}

function flipCard() {
  fcState.flipped = !fcState.flipped;
  const fcInner = document.getElementById("fcInner");
  if (fcInner) fcInner.classList.toggle("is-flipped", fcState.flipped);
}

function markKnown(known) {
  const p = loadProgress(currentId);
  const i = fcState.index;
  if (!p.knownFlashcards) p.knownFlashcards = [];
  if (known) {
    if (!p.knownFlashcards.includes(i)) p.knownFlashcards.push(i);
  } else {
    p.knownFlashcards = p.knownFlashcards.filter((x) => x !== i);
  }
  saveProgress(currentId, p);
  renderFlashcard();
}

function renderFlashcard(capsule = loadCapsule(currentId)) {
  const fcInner = document.getElementById("fcInner");
  if (!fcInner) return;
  const fcFront = fcInner.querySelector(".fc-front");
  const fcBack = fcInner.querySelector(".fc-back");
  const counter = document.getElementById("fcCounters");

  const cards = capsule.flashcards || [];
  if (cards.length === 0) {
    if (fcFront) fcFront.textContent = "No flashcards";
    if (fcBack) fcBack.textContent = "Add some in Author mode";
    if (counter) counter.textContent = "0 cards";
    return;
  }

  const card = cards[fcState.index];
  if (fcFront) fcFront.textContent = card.front || "";
  if (fcBack) fcBack.textContent = card.back || "";
  if (counter) {
    const p = loadProgress(currentId);
    counter.textContent = `${fcState.index + 1}/${cards.length} • Known: ${p.knownFlashcards?.length || 0}`;
  }
}

/*  Quiz  */
function setupQuiz(capsule) {
  quizState = { qIndex: 0, correct: 0 };
}

function startQuiz() {
  const capsule = loadCapsule(currentId);
  const qs = capsule.quiz || [];
  const area = document.getElementById("quizArea");
  if (!area) return;

  if (qs.length === 0) {
    area.innerHTML = `<p class="text-muted">No quiz questions available.</p>`;
    return;
  }

  showQuestion(qs, area);
}

function showQuestion(qs, area) {
  if (quizState.qIndex >= qs.length) {
    const pct = Math.round((quizState.correct / qs.length) * 100);
    const p = loadProgress(currentId);
    if (pct > (p.bestScore || 0)) {
      p.bestScore = pct;
      saveProgress(currentId, p);
    }

    area.innerHTML = `
      <div class="p-3 text-center">
        <h4>Result: ${pct}%</h4>
        <p>${quizState.correct}/${qs.length} correct</p>
        <button id="retryQuiz" class="btn btn-outline-light btn-sm">Retry</button>
      </div>
    `;

    const retryBtn = document.getElementById("retryQuiz");
    if (retryBtn) retryBtn.onclick = () => {
      quizState = { qIndex: 0, correct: 0 };
      showQuestion(qs, area);
    };
    return;
  }

  const q = qs[quizState.qIndex];
  area.innerHTML = `
    <div>
      <h5>Q${quizState.qIndex + 1}: ${q.question}</h5>
      <div class="list-group mt-2">
        ${q.choices.map((c, i) => `<button class="list-group-item list-group-item-action quiz-choice" data-i="${i}">${c}</button>`).join("")}
      </div>
    </div>
  `;

  area.querySelectorAll(".quiz-choice").forEach((btn) => {
    btn.onclick = () => {
      const selected = Number(btn.dataset.i);
      if (selected === q.answer) {
        btn.classList.add("list-group-item-success");
        quizState.correct++;
      } else {
        btn.classList.add("list-group-item-danger");
        const correctBtn = area.querySelector(`.quiz-choice[data-i='${q.answer}']`);
        if (correctBtn) correctBtn.classList.add("list-group-item-success");
      }
      setTimeout(() => {
        quizState.qIndex++;
        showQuestion(qs, area);
      }, 800);
    };
  });
}
