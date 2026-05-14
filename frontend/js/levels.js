import { apiGet } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";

requireAuth();
renderSidebar();
await hydrateLayout("levels");

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
if (pageTitle) pageTitle.textContent = "Levels";
if (pageSubtitle) pageSubtitle.textContent = "Progress through levels and scenarios";

const content = document.getElementById("page-content");
if (content) {
  content.innerHTML = `
    <div class="card">
      <h3>Levels</h3>
      <div id="levels-container" class="grid" style="gap:20px; margin-top:12px;"></div>
    </div>
    <div class="card mt-3">
      <h3 id="scenarios-title">Scenarios</h3>
      <ul id="scenarios-list" class="list"></ul>
    </div>
  `;
}

const levelsContainer = document.getElementById("levels-container");
const scenariosList = document.getElementById("scenarios-list");
const scenariosTitle = document.getElementById("scenarios-title");

function difficultyPill(diff) {
  const d = (diff || "").toLowerCase();
  if (d === "easy") return `<span class="pill easy">Easy</span>`;
  if (d === "medium") return `<span class="pill medium">Medium</span>`;
  return `<span class="pill hard">Hard</span>`;
}

function statusPill(status) {
  if (status === "completed") return `<span class="pill completed">Completed</span>`;
  if (status === "unlocked") return `<span class="pill unlocked">Unlocked</span>`;
  return `<span class="pill locked">Locked</span>`;
}

async function loadScenarios(levelId, levelTitle) {
  const data = await apiGet(`/api/levels/${levelId}/scenarios`);
  if (scenariosTitle) scenariosTitle.textContent = `Scenarios • ${levelTitle}`;
  scenariosList.innerHTML = "";
  data.scenarios.forEach((sc) => {
    const li = document.createElement("li");
    const disabled = sc.status === "locked" ? "disabled" : "";
    li.innerHTML = `
      <div class="space-between">
        <div>
          <strong>${sc.title}</strong>
          <div class="muted">${difficultyPill(sc.difficulty)} ${statusPill(sc.status)} • Best: ${sc.best_score}</div>
        </div>
        <button ${disabled} data-id="${sc.id}">Open</button>
      </div>
    `;
    const btn = li.querySelector("button");
    if (btn) {
      btn.addEventListener("click", () => {
        if (!disabled) window.location.href = `simulation.html?scenario_id=${sc.id}`;
      });
    }
    scenariosList.appendChild(li);
  });
  if (!data.scenarios.length) {
    scenariosList.innerHTML = "<li class='muted'>No scenarios in this level.</li>";
  }
}

async function loadLevels() {
  const data = await apiGet("/api/levels");
  levelsContainer.innerHTML = "";
  data.levels.forEach((lvl, idx) => {
    const row = document.createElement("div");
    row.className = "level-row";
    row.innerHTML = `
      <div class="level-badge">L${lvl.order_num}</div>
      <div class="level-content">
        <div class="space-between">
          <div>
            <h3 style="margin:0;">${lvl.title}</h3>
            <div class="muted">${lvl.description || ""}</div>
            <div class="mt-1">${lvl.progress_percent}% complete</div>
            <div class="progress-bar"><div class="progress-fill" style="width:${lvl.progress_percent}%"></div></div>
          </div>
          <button class="btn-ghost" type="button">View</button>
        </div>
      </div>
    `;
    row.querySelector("button").addEventListener("click", () => {
      loadScenarios(lvl.id, lvl.title);
      const target = document.getElementById("scenarios-title");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    if (idx === data.levels.length - 1) {
      row.style.setProperty("--last", "true");
      row.style.position = "relative";
      row.style.marginBottom = "0";
    }
    levelsContainer.appendChild(row);
  });
}

loadLevels().catch((err) => {
  console.error(err);
  alert("Failed to load levels");
});
