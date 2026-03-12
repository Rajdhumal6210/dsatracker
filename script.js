/**
 * DSA Practice Tracker — script.js
 *
 * How data is stored:
 *   We use localStorage to keep an array of "problem" objects.
 *   Each object looks like:
 *   {
 *     id         : number  (Date.now() at creation time)
 *     title      : string
 *     platform   : string
 *     difficulty : "Easy" | "Medium" | "Hard"
 *     topic      : string
 *     revisit    : boolean
 *     addedOn    : string  (ISO date string)
 *   }
 *
 * ─── FUTURE BACKEND INTEGRATION NOTE ──────────────────────────
 * When you're ready to store problems in a real database, here's the plan:
 *
 *  1. Replace every `loadProblems()` call with:
 *       fetch('/api/problems')
 *         .then(r => r.json())
 *         .then(data => { problems = data; renderTable(); })
 *
 *  2. Replace every `saveProblems()` call with individual REST calls:
 *       POST   /api/problems          → add a new problem (send JSON body)
 *       PATCH  /api/problems/:id      → toggle revisit flag
 *       DELETE /api/problems/:id      → remove a problem
 *
 *  3. Remove the localStorage lines from loadProblems() / saveProblems().
 *
 * You can prototype the backend cheaply with:
 *   - json-server (npm i -g json-server  →  json-server --watch db.json)
 *   - A simple Node.js/Express + SQLite setup
 *   - A FastAPI backend (Python)
 * ──────────────────────────────────────────────────────────────
 */

"use strict";

// ── Constants ──────────────────────────────────────────────────
const STORAGE_KEY = "dsa_tracker_problems";

// ── State ──────────────────────────────────────────────────────
/** @type {Array<Object>} */
let problems = [];

// ── DOM references ─────────────────────────────────────────────
const form            = document.getElementById("problem-form");
const titleInput      = document.getElementById("title");
const platformInput   = document.getElementById("platform");
const difficultyInput = document.getElementById("difficulty");
const topicInput      = document.getElementById("topic");
const linkInput       = document.getElementById("link");
const clearFormBtn    = document.getElementById("clear-form-btn");

const searchInput       = document.getElementById("search-input");
const filterDifficulty  = document.getElementById("filter-difficulty");
const filterTopic       = document.getElementById("filter-topic");
const filterRevisit     = document.getElementById("filter-revisit");

const problemsBody = document.getElementById("problems-body");
const emptyMsg     = document.getElementById("empty-msg");

const statTotal  = document.getElementById("stat-total");
const statEasy   = document.getElementById("stat-easy");
const statMedium = document.getElementById("stat-medium");
const statHard   = document.getElementById("stat-hard");

// ── LocalStorage helpers ────────────────────────────────────────

/**
 * Load problems from localStorage into the `problems` array.
 *
 * BACKEND NOTE: Swap this entire function body with a fetch() call
 * to GET /api/problems when you have a server running.
 */
function loadProblems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    problems = raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Could not parse localStorage data:", e);
    problems = [];
  }
}

/**
 * Persist the current `problems` array to localStorage.
 *
 * BACKEND NOTE: Remove this function entirely when using a backend.
 * Each mutation (add/delete/patch) should call the relevant API endpoint.
 */
function saveProblems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(problems));
}

// ── Stats ───────────────────────────────────────────────────────

/** Recalculate and display top stats from the full problems array. */
function updateStats() {
  const total  = problems.length;
  const easy   = problems.filter(p => p.difficulty === "Easy").length;
  const medium = problems.filter(p => p.difficulty === "Medium").length;
  const hard   = problems.filter(p => p.difficulty === "Hard").length;

  statTotal.textContent  = total;
  statEasy.textContent   = easy;
  statMedium.textContent = medium;
  statHard.textContent   = hard;
}

// ── Render ──────────────────────────────────────────────────────

/**
 * Apply current filters and render the table rows.
 * Called on any state change (add, delete, toggle, filter).
 */
function renderTable() {
  updateStats();

  // --- Build filtered list ---
  const searchTerm = searchInput.value.trim().toLowerCase();
  const diffFilter = filterDifficulty.value;
  const topicFilter = filterTopic.value;
  const revisitOnly = filterRevisit.checked;

  const filtered = problems.filter(p => {
    if (searchTerm  && !p.title.toLowerCase().includes(searchTerm)) return false;
    if (diffFilter  && p.difficulty !== diffFilter)                 return false;
    if (topicFilter && p.topic      !== topicFilter)                return false;
    if (revisitOnly && !p.revisit)                                  return false;
    return true;
  });

  // --- Clear previous rows ---
  problemsBody.innerHTML = "";

  if (filtered.length === 0) {
    emptyMsg.style.display = "block";
    // Hide table header visually when empty (but keep it in DOM for accessibility)
    document.getElementById("problems-table").style.display = "none";
    return;
  }

  document.getElementById("problems-table").style.display = "table";
  emptyMsg.style.display = "none";

  // --- Render rows ---
  filtered.forEach((problem, index) => {
    const tr = document.createElement("tr");

    // Highlight rows marked for revisit
    if (problem.revisit) {
      tr.classList.add("revisit-row");
    }

    // Difficulty badge class
    const badgeClass = {
      Easy:   "badge-easy",
      Medium: "badge-medium",
      Hard:   "badge-hard",
    }[problem.difficulty] || "";

    // Revisit button label
    const revisitLabel = problem.revisit ? "★ Revisit" : "Revisit";
    const revisitClass = problem.revisit ? "btn-revisit marked" : "btn-revisit";

    // Format date nicely
    const dateStr = new Date(problem.addedOn).toLocaleDateString("en-IN", {
      day:   "2-digit",
      month: "short",
      year:  "numeric"
    });

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>
        <strong>${escapeHtml(problem.title)}</strong>
        <br /><span style="font-size:0.75rem;color:#888;">${dateStr}</span>
      </td>
      <td>${escapeHtml(problem.platform)}</td>
      <td><span class="badge ${badgeClass}">${problem.difficulty}</span></td>
      <td>${escapeHtml(problem.topic)}</td>
      <td style="text-align:center;">
        ${problem.link
          ? `<a href="${escapeHtml(problem.link)}" target="_blank" rel="noopener noreferrer" class="problem-link">Open ↗</a>`
          : "—"
        }
      </td>
      <td style="text-align:center;">${problem.revisit ? "Yes" : "—"}</td>
      <td>
        <button
          class="${revisitClass}"
          data-id="${problem.id}"
          data-action="revisit"
          title="Toggle revisit flag"
        >${revisitLabel}</button>
        <button
          class="btn-delete"
          data-id="${problem.id}"
          data-action="delete"
          title="Delete this entry"
        >Delete</button>
      </td>
    `;

    problemsBody.appendChild(tr);
  });
}

// ── Helpers ─────────────────────────────────────────────────────

/**
 * Escape user-provided text before inserting into the DOM
 * to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  const div = document.createElement("div");
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

/** Generate a simple unique ID based on timestamp + random suffix. */
function generateId() {
  return Date.now() + Math.floor(Math.random() * 1000);
}

// ── Event: Submit form ──────────────────────────────────────────
form.addEventListener("submit", function (e) {
  e.preventDefault();

  const title      = titleInput.value.trim();
  const platform   = platformInput.value;
  const difficulty = difficultyInput.value;
  const topic      = topicInput.value;

  // Basic validation (HTML5 `required` handles most cases, but we double-check)
  if (!title || !platform || !difficulty || !topic) {
    alert("Please fill in all fields.");
    return;
  }

  /** @type {Object} */
  // Normalise the URL — keep empty string if nothing was typed
  const link = linkInput.value.trim();

  /** @type {Object} */
  const newProblem = {
    id:         generateId(),
    title,
    platform,
    difficulty,
    topic,
    link,
    revisit:    false,
    addedOn:    new Date().toISOString(),
  };

  // Add to state and persist
  problems.unshift(newProblem); // newest first
  saveProblems();
  renderTable();

  // Reset form
  form.reset();
  titleInput.focus();
});

// ── Event: Clear form ───────────────────────────────────────────
clearFormBtn.addEventListener("click", function () {
  form.reset();
  titleInput.focus();
});

// ── Event: Table actions (delete / revisit) ─────────────────────
// We use event delegation on the table body — one listener handles all rows.
problemsBody.addEventListener("click", function (e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const id     = Number(btn.dataset.id);
  const action = btn.dataset.action;

  if (action === "delete") {
    if (!confirm("Remove this problem from your log?")) return;
    problems = problems.filter(p => p.id !== id);
    saveProblems();
    renderTable();
  }

  if (action === "revisit") {
    const problem = problems.find(p => p.id === id);
    if (!problem) return;
    problem.revisit = !problem.revisit;
    saveProblems();
    renderTable();
  }
});

// ── Event: Filters ──────────────────────────────────────────────
// Any change in the filter bar re-renders the table; no data is changed.
[searchInput, filterDifficulty, filterTopic, filterRevisit].forEach(el => {
  el.addEventListener("input", renderTable);
  el.addEventListener("change", renderTable);
});

// ── Initialise ──────────────────────────────────────────────────
(function init() {
  loadProblems();
  renderTable();
})();
