import { apiGet } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";

requireAuth();
renderSidebar();

const currentUser = await hydrateLayout("performance");
const role = currentUser?.role || "user";

const content = document.getElementById("page-content");

if (content) {
  content.innerHTML = `
    <div class="card banner">
      <div class="space-between">
        <div>
          <div class="muted">Performance Analysis</div>
          <h2 style="margin:4px 0;">
            ${role === "instructor" ? "Review learner performance" : "Your performance insights"}
          </h2>
          <div class="muted">Lightweight, rule-based analysis to support grading.</div>
        </div>
        <div class="pill completed">${role === "instructor" ? "Instructor" : "Learner"}</div>
      </div>
    </div>

    <div class="card" id="perf-list-card">
      <h3 class="mb-0">
        ${role === "instructor" ? "Recent analyses (my learners)" : "My analyses"}
      </h3>
      <div class="muted small">Shows compact summaries and rule-based insights.</div>
      <div id="perf-cards" class="perf-card-list"></div>
    </div>
  `;
}

const perfCards = document.getElementById("perf-cards");

function safeParseAnalysis(value) {
  if (!value) return {};

  if (typeof value === "object") {
    return value;
  }

  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }

  return {};
}

function toList(value) {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string") {
    return value
      .split("|")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function renderRows(list) {
  if (!perfCards) return;

  perfCards.innerHTML = "";

  if (!list.length) {
    perfCards.innerHTML = `<div class="muted">No performance analysis yet.</div>`;
    return;
  }

  list.forEach((p) => {
    const analysis = safeParseAnalysis(p.analysis_json);

    const strengths = toList(analysis.strengths || analysis.strengthsText);
    const weaknesses = toList(analysis.weaknesses || analysis.weaknessesText);
    const summary = analysis.summaryText || analysis.summary || "—";

    const mistakes =
      analysis.mistakes ??
      p.wrong_actions ??
      p.critical_mistakes ??
      "—";

    const card = document.createElement("div");
    card.className = "perf-card";

    card.innerHTML = `
      <div class="perf-card-header">
        <div>
          <p class="perf-card-label">Scenario</p>
          <h4 class="perf-card-title">${p.scenario_title || p.scenario_id}</h4>
        </div>
        <div class="perf-card-badges">
          <span class="perf-card-badge ${p.passed ? "pass" : "fail"}">${
            p.passed === null || p.passed === undefined ? "Unknown" : p.passed ? "Pass" : "Fail"
          }</span>
        </div>
      </div>
      <div class="perf-card-meta">
        <div class="perf-card-meta-item"><span class="perf-card-label">Score</span><strong>${p.final_score ?? "—"}</strong></div>
        <div class="perf-card-meta-item"><span class="perf-card-label">Mistakes</span><strong>${mistakes}</strong></div>
        <div class="perf-card-meta-item"><span class="perf-card-label">Level</span><strong>${analysis.performanceLevel || "—"}</strong></div>
        <div class="perf-card-meta-item"><span class="perf-card-label">Date</span><strong>${p.created_at ? new Date(p.created_at).toLocaleString() : "—"}</strong></div>
      </div>
      <div class="perf-card-analysis">
        <div class="perf-card-section">
          <h4>Strengths</h4>
          <p>${strengths.length ? strengths.join("; ") : "—"}</p>
        </div>
        <div class="perf-card-section">
          <h4>Weaknesses</h4>
          <p>${weaknesses.length ? weaknesses.join("; ") : "—"}</p>
        </div>
        <div class="perf-card-section">
          <h4>Summary</h4>
          <p>${summary}</p>
        </div>
      </div>
    `;

    perfCards.appendChild(card);
  });
}

async function loadMine() {
  const res = await apiGet("/api/performance/me");
  renderRows(res.performances || []);
}

async function loadInstructorView() {
  const res = await apiGet("/api/performance/me");
  renderRows(res.performances || []);
}

if (role === "instructor") {
  loadInstructorView().catch((err) => {
    console.error(err);
    alert("Failed to load performance");
  });
} else {
  loadMine().catch((err) => {
    console.error(err);
    alert("Failed to load performance");
  });
}