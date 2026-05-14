import { apiGet, apiPost } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";

requireAuth();
renderSidebar();
const currentUser = await hydrateLayout("grades");
const role = currentUser?.role || "user";
const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
if (pageTitle) pageTitle.textContent = "Grades";
if (pageSubtitle) pageSubtitle.textContent = role === "instructor" ? "Assess learners" : "Instructor feedback";

const content = document.getElementById("page-content");
if (content) {
  content.innerHTML = `
    <div class="card banner">
      <div class="space-between">
        <div>
          <div class="muted">Assessment Center</div>
          <h2 style="margin:4px 0;">${role === "instructor" ? "Grade learners" : "View your feedback"}</h2>
          <div class="muted">${role === "instructor" ? "Assign grades and leave constructive feedback." : "See instructor grades and comments."}</div>
        </div>
        <div class="pill completed">${role === "instructor" ? "Instructor" : "Learner"}</div>
      </div>
    </div>
    <div id="grades-body"></div>
  `;
}

const body = document.getElementById("grades-body");
let scenarios = [];
let students = [];

function renderLearner() {
  if (!body) return;
  body.innerHTML = `
    <div class="card">
      <h3 class="mb-0">My Grades</h3>
      <div class="muted small">Instructor feedback will appear here.</div>
      <div class="table-wrap" style="overflow:auto; margin-top:12px;">
        <table>
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Grade</th>
              <th>Feedback</th>
              <th>Instructor</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody id="my-grades"></tbody>
        </table>
      </div>
    </div>
  `;
}

function renderInstructor() {
  if (!body) return;
  body.innerHTML = `
    <div class="card">
      <h3 class="mb-0">Assign Grade</h3>
      <p class="muted small">Select a learner, optionally pick a scenario, and record a grade with feedback.</p>
      <div id="grade-status"></div>
      <form id="grade-form" class="grade-form">
        <div>
          <label for="student-select">Learner</label>
          <select id="student-select" required></select>
        </div>
        <div>
          <label for="scenario-select">Scenario (optional)</label>
          <select id="scenario-select"></select>
        </div>
        <div>
          <label for="grade-input">Grade (0-100)</label>
          <input id="grade-input" type="number" min="0" max="100" required>
        </div>
        <div style="grid-column: 1 / -1;">
          <label for="feedback-input">Feedback / Comment</label>
          <textarea id="feedback-input" rows="3" placeholder="Actionable feedback for the learner"></textarea>
        </div>
        <div style="grid-column: 1 / -1;">
          <button type="submit">Save Grade</button>
        </div>
      </form>
    </div>

    <div class="card grade-list mt-3">
      <div class="space-between">
        <h3 class="mb-0">Grades Given</h3>
        <span class="muted small">Newest first</span>
      </div>
      <div class="table-wrap" style="overflow:auto; margin-top:12px;">
        <table>
          <thead>
            <tr>
              <th>Learner</th>
              <th>Scenario</th>
              <th>Grade</th>
              <th>Feedback</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody id="given-grades"></tbody>
        </table>
      </div>
    </div>
  `;
}

function renderMyGrades(list) {
  const tbody = document.getElementById("my-grades");
  if (!tbody) return;
  tbody.innerHTML = "";
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted">No grades yet.</td></tr>`;
    return;
  }
  list.forEach((g) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${g.scenario_title || "General"}</td>
      <td>${g.grade}</td>
      <td>${g.feedback || "—"}</td>
      <td>${g.instructor_name || g.instructor_email}</td>
      <td>${new Date(g.created_at).toLocaleString()}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderGivenGrades(list) {
  const tbody = document.getElementById("given-grades");
  if (!tbody) return;
  tbody.innerHTML = "";
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted">No grades given yet.</td></tr>`;
    return;
  }
  list.forEach((g) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${g.user_name} (${g.user_email})</td>
      <td>${g.scenario_title || "General"}</td>
      <td>${g.grade}</td>
      <td>${g.feedback || "—"}</td>
      <td>${new Date(g.created_at).toLocaleString()}</td>
    `;
    tbody.appendChild(tr);
  });
}

function fillSelect(selectId, data, placeholder) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = placeholder ? `<option value="">${placeholder}</option>` : "";
  data.forEach((item) => {
    sel.innerHTML += `<option value="${item.id}">${item.title || item.full_name}</option>`;
  });
}

async function loadMyGrades() {
  const res = await apiGet("/api/grades/me");
  renderMyGrades(res.grades || []);
}

async function loadGivenGrades() {
  const res = await apiGet("/api/grades/given");
  renderGivenGrades(res.grades || []);
}

async function loadScenarios() {
  const res = await apiGet("/api/scenarios");
  scenarios = res.scenarios || [];
}

async function loadStudents() {
  const res = await apiGet("/api/messages/students");
  students = res.students || [];
}

async function loadLatestPerformance(userId) {
  const perfBox = document.getElementById("grade-status");
  if (!perfBox) return;
  perfBox.className = "note";
  perfBox.textContent = "Loading performance analysis...";
  try {
    // try latest overall; if scenario selected later, we can refine
    const res = await apiGet(`/api/performance/user/${userId}`);
    const latest = (res.performances || [])[0];
    if (!latest) {
      perfBox.textContent = "No performance analysis available yet.";
      return;
    }
    const a = latest.analysis_json || {};
    perfBox.className = "success";
    perfBox.innerHTML = `
      <strong>Latest analysis</strong> • ${latest.scenario_title || "Scenario"}<br>
      Level: ${a.performanceLevel || "—"} • Score: ${latest.final_score ?? "—"} • Pass: ${latest.passed ? "Yes" : "No"}<br>
      Strengths: ${(a.strengths || []).join("; ") || "—"}<br>
      Weaknesses: ${(a.weaknesses || []).join("; ") || "—"}<br>
      Summary: ${a.summaryText || "—"}
    `;
  } catch (err) {
    perfBox.className = "error";
    perfBox.textContent = err.message;
  }
}

function attachFormHandler() {
  const form = document.getElementById("grade-form");
  const statusEl = document.getElementById("grade-status");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (statusEl) statusEl.textContent = "";
    const studentId = Number(document.getElementById("student-select").value);
    const scenarioIdVal = document.getElementById("scenario-select").value;
    const gradeVal = Number(document.getElementById("grade-input").value);
    const feedbackVal = document.getElementById("feedback-input").value;
    const payload = {
      user_id: studentId,
      grade: gradeVal,
      feedback: feedbackVal,
    };
    if (scenarioIdVal) payload.scenario_id = Number(scenarioIdVal);
    try {
      await apiPost("/api/grades", payload);
      if (statusEl) {
        statusEl.className = "success";
        statusEl.textContent = "Grade saved.";
      }
      form.reset();
      await loadGivenGrades();
    } catch (err) {
      if (statusEl) {
        statusEl.className = "error";
        statusEl.textContent = err.message;
      }
    }
  });
}

if (role === "instructor") {
  renderInstructor();
  await Promise.all([loadScenarios(), loadStudents()]);
  fillSelect("student-select", students, "");
  fillSelect("scenario-select", [{ id: "", title: "General feedback (no scenario)" }, ...scenarios]);
  const status = document.getElementById("grade-status");
  if (status && !students.length) {
    status.className = "note";
    status.textContent = "No learners available yet. Grades can be added once students register.";
  }
  const studentSelect = document.getElementById("student-select");
  if (studentSelect) {
    studentSelect.addEventListener("change", () => {
      const v = Number(studentSelect.value);
      if (!Number.isNaN(v)) loadLatestPerformance(v);
    });
    const initial = Number(studentSelect.value);
    if (!Number.isNaN(initial)) loadLatestPerformance(initial);
  }
  attachFormHandler();
  await loadGivenGrades();
} else {
  renderLearner();
  await loadMyGrades();
}
