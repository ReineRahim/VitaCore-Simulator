import { apiGet } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";

requireAuth();
renderSidebar();
await hydrateLayout("attempts");

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
if (pageTitle) pageTitle.textContent = "Attempts";
if (pageSubtitle) pageSubtitle.textContent = "Your recent activity";

const content = document.getElementById("page-content");
if (content) {
  content.innerHTML = `
    <div class="grid grid-4" id="attempt-stats"></div>
    <div class="card mt-3">
      <div class="space-between">
        <h3>All Attempts</h3>
        <div class="row" style="gap:8px;">
          <input id="filter-input" type="text" placeholder="Filter by scenario title" style="width:220px;">
          <button class="btn-ghost" id="filter-clear">Clear</button>
        </div>
      </div>
      <div class="muted">Latest 50 attempts</div>
      <div class="table-wrap" style="overflow:auto; margin-top:12px;">
        <table id="attempts-table">
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Level</th>
              <th>Score</th>
              <th>Status</th>
              <th>Duration</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
    </div>
  `;
}

const statsEl = document.getElementById("attempt-stats");
const tbody = document.querySelector("#attempts-table tbody");
const filterInput = document.getElementById("filter-input");
const filterClear = document.getElementById("filter-clear");
let attemptsCache = [];
let scenarioMap = new Map();

function pill(status) {
  return `<span class="pill ${status ? "completed" : "locked"}">${status ? "Passed" : "Failed"}</span>`;
}

function msDate(d) {
  return new Date(d).toLocaleString();
}

function duration(sec) {
  if (sec === null || sec === undefined) return "—";
  return `${sec}s`;
}

function renderAttempts(list) {
  if (!tbody) return;
  tbody.innerHTML = "";
  list.forEach((a) => {
    const sc = scenarioMap.get(a.scenario_id) || {};
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${sc.title || a.scenario_id}</td>
      <td>${sc.level_title || sc.level_id || "—"}</td>
      <td>${a.score}</td>
      <td>${pill(a.passed)}</td>
      <td>${duration(a.time_seconds)}</td>
      <td>${msDate(a.created_at)}</td>
    `;
    tbody.appendChild(tr);
  });
  if (list.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="6" class="muted">No attempts yet.</td>`;
    tbody.appendChild(tr);
  }
}

async function loadAttempts() {
  let attemptsData = { attempts: [] };
  let scenariosData = { scenarios: [] };

  try {
    attemptsData = await apiGet("/api/attempts?limit=50");
  } catch (attemptsErr) {
    console.error('Failed to load attempt records:', attemptsErr);
  }

  try {
    scenariosData = await apiGet("/api/scenarios");
  } catch (scenariosErr) {
    console.error('Failed to load scenario metadata:', scenariosErr);
  }

  scenarioMap = new Map();
  Array.isArray(scenariosData.scenarios) && scenariosData.scenarios.forEach((s) => scenarioMap.set(s.id, s));

  attemptsCache = Array.isArray(attemptsData.attempts) ? attemptsData.attempts : [];
  const total = attemptsCache.length;
  const avg = total ? Math.round(attemptsCache.reduce((a, b) => a + Number(b.score || 0), 0) / total) : 0;
  const passRate = total ? Math.round((attemptsCache.filter((a) => a.passed).length / total) * 100) : 0;
  const best = attemptsCache.reduce((m, a) => Math.max(m, Number(a.score || 0)), 0);

  if (statsEl) {
    statsEl.innerHTML = `
      <div class="card"><div class="muted">Total Attempts</div><h2>${total}</h2></div>
      <div class="card"><div class="muted">Average Score</div><h2>${avg}</h2></div>
      <div class="card"><div class="muted">Pass Rate</div><h2>${passRate}%</h2></div>
      <div class="card"><div class="muted">Best Score</div><h2>${best}</h2></div>
    `;
  }

  renderAttempts(attemptsCache);
}

if (filterInput) {
  filterInput.addEventListener("input", () => {
    const q = filterInput.value.toLowerCase();
    const filtered = attemptsCache.filter((a) => {
      const sc = scenarioMap.get(a.scenario_id) || {};
      return (sc.title || "").toLowerCase().includes(q);
    });
    renderAttempts(filtered);
  });
}

if (filterClear) {
  filterClear.addEventListener("click", () => {
    if (filterInput) filterInput.value = "";
    renderAttempts(attemptsCache);
  });
}

loadAttempts().catch((err) => {
  console.error('Failed to initialize attempts page:', err);
});
