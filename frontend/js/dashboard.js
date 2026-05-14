import { apiGet } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";

requireAuth();
renderSidebar();
const currentUser = await hydrateLayout("dashboard");

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
if (pageTitle) pageTitle.textContent = "Dashboard";
if (pageSubtitle) pageSubtitle.textContent = currentUser?.role === "instructor" ? "Instructor overview" : "Your training overview";

const content = document.getElementById("page-content");
const isInstructor = currentUser?.role === "instructor";

function statCard(label, value, sub) {
  return `
    <div class="card">
      <div class="muted">${label}</div>
      <h2 style="margin:6px 0;">${value}</h2>
      <div class="muted">${sub || ""}</div>
    </div>
  `;
}

function progressBar(percent) {
  return `<div class="progress-bar"><div class="progress-fill" style="width:${percent}%"></div></div>`;
}

async function getNextScenario() {
  const data = await apiGet("/api/scenarios");
  const unlocked = data.scenarios.find((s) => s.status === "unlocked");
  if (unlocked) return unlocked;
  return data.scenarios[0];
}

function renderInstructor(data) {
  if (!content) return;
  content.innerHTML = `
    <div class="card banner">
      <div class="space-between">
        <div>
          <div class="muted">Instructor Portal</div>
          <h2 style="margin:4px 0;">Welcome back, ${data.user.full_name}</h2>
          <div class="muted">Guide learners, review grades, and answer messages.</div>
        </div>
        <div class="pill completed">Instructor</div>
      </div>
    </div>
    <div class="grid grid-4" id="stats-row"></div>
    <div class="grid grid-2 mt-3">
      <div class="card" id="conv-panel"></div>
      <div class="card" id="grades-panel"></div>
    </div>
    <div class="card mt-3" id="actions-panel"></div>
  `;

  const stats = data.instructor_summary || {};
  const statsRow = document.getElementById("stats-row");
  if (statsRow) {
    statsRow.innerHTML =
      statCard("Students", stats.total_students || 0, "Registered learners") +
      statCard("Conversations", stats.conversations || 0, "Active threads") +
      statCard("Grades Given", stats.grades_given || 0, "Total issued") +
      statCard("Messages (7d)", stats.messages_last_7d || 0, "Recent activity");
  }

  const convPanel = document.getElementById("conv-panel");
  if (convPanel) {
    convPanel.innerHTML = `
      <div class="space-between">
        <h3 class="mb-0">Recent Messages</h3>
        <a class="btn-ghost" href="messages.html">Open Messages</a>
      </div>
      <ul class="list" id="recent-messages"></ul>
    `;
    const list = document.getElementById("recent-messages");
    if (list) {
      if (!data.recent_messages || data.recent_messages.length === 0) {
        list.innerHTML = "<li class='muted'>No messages yet.</li>";
      } else {
        data.recent_messages.forEach((m) => {
          const li = document.createElement("li");
          li.innerHTML = `
            <div class="space-between">
              <div>
                <strong>${m.student_name}</strong>
                <div class="muted small">${new Date(m.created_at).toLocaleString()}</div>
              </div>
              <div class="muted" style="max-width:260px;">${m.message_text}</div>
            </div>
          `;
          list.appendChild(li);
        });
      }
    }
  }

  const gradesPanel = document.getElementById("grades-panel");
  if (gradesPanel) {
    gradesPanel.innerHTML = `
      <div class="space-between">
        <h3 class="mb-0">Recent Grades</h3>
        <a class="btn-ghost" href="grades.html">Manage Grades</a>
      </div>
      <ul class="list" id="recent-grades"></ul>
    `;
    const list = document.getElementById("recent-grades");
    if (list) {
      if (!data.recent_grades || data.recent_grades.length === 0) {
        list.innerHTML = "<li class='muted'>No grades assigned yet.</li>";
      } else {
        data.recent_grades.forEach((g) => {
          const li = document.createElement("li");
          li.innerHTML = `
            <div class="space-between">
              <div>
                <strong>${g.user_name}</strong>
                <div class="muted small">${g.scenario_title || "General feedback"}</div>
              </div>
              <div class="pill completed">${g.grade}</div>
            </div>
            <div class="muted small">${new Date(g.created_at).toLocaleString()}</div>
          `;
          list.appendChild(li);
        });
      }
    }
  }

  const actionsPanel = document.getElementById("actions-panel");
  if (actionsPanel) {
    actionsPanel.innerHTML = `
      <h3 class="mb-0">Quick Actions</h3>
      <div class="row mt-1" style="flex-wrap:wrap; gap:10px;">
        <a class="btn" href="messages.html">Reply to Messages</a>
        <a class="btn-secondary" href="grades.html">Grade Learners</a>
        <a class="btn-ghost" href="levels.html">Review Scenarios</a>
      </div>
      <p class="muted small">Use the messaging area to answer learner questions and provide feedback.</p>
    `;
  }
}

async function loadDashboard() {
  const data = await apiGet("/api/dashboard");
  if (isInstructor) {
    renderInstructor(data);
    return;
  }

  if (content) {
    content.innerHTML = `
      <div class="card banner">
        <div class="space-between">
          <div>
            <div class="muted">Training Portal</div>
            <h2 style="margin:4px 0;">Welcome back</h2>
            <div class="muted">Learn safely. Practice with guidance.</div>
          </div>
          <div class="pill completed" id="user-name">Student</div>
        </div>
      </div>
      <div class="grid grid-4" id="stats-row"></div>
      <div class="grid grid-2 mt-3">
        <div class="card" id="continue-panel"></div>
        <div class="card" id="certificate-panel"></div>
      </div>
      <div class="grid grid-2 mt-3">
        <div class="card">
          <div class="space-between">
            <h3 class="mb-0">Recent Attempts</h3>
            <a class="btn-ghost" href="attempts.html">View all</a>
          </div>
          <ul class="list" id="attempts-list"></ul>
        </div>
        <div class="card">
          <h3 class="mb-0">Safety Tip of the Day</h3>
          <p class="muted">Stay calm, check for hazards, and call for help before intervening. Protect yourself with gloves when available.</p>
          <div class="note">Scene safety first. Never become the second victim.</div>
        </div>
      </div>
      <div class="card mt-3">
        <div class="space-between">
          <h3 class="mb-0">Levels</h3>
          <a class="btn-ghost" href="levels.html">Open Levels</a>
        </div>
        <div id="levels-list" class="grid grid-3 mt-2"></div>
      </div>
    `;
  }

  const statsRow = document.getElementById("stats-row");
  const levelsList = document.getElementById("levels-list");
  const attemptsList = document.getElementById("attempts-list");
  const certPanel = document.getElementById("certificate-panel");
  const continuePanel = document.getElementById("continue-panel");

  const userNameEl = document.getElementById("user-name");
  const chip = document.getElementById("profile-email");
  if (userNameEl) userNameEl.textContent = data.user?.full_name || "Student";
  if (chip) chip.textContent = data.user?.email || "";

  const counts = data.counts || {};
  const scores = data.scores || {};
  const progressPercent = typeof scores.overall_progress_percent === 'number' ? scores.overall_progress_percent : 0;

  if (statsRow) {
    statsRow.innerHTML =
      statCard("Total Scenarios", counts.total_scenarios || 0, "Across all levels") +
      statCard("Completed", counts.completed_scenarios || 0, "Finished scenarios") +
      statCard("Unlocked", counts.unlocked_scenarios || 0, "Ready to attempt") +
      statCard("Progress", `${progressPercent}%`, progressBar(progressPercent));
  }

  if (continuePanel) {
    let next = null;
    try {
      next = await getNextScenario();
    } catch (getNextErr) {
      console.error('Failed to load next scenario:', getNextErr);
    }
    continuePanel.innerHTML = `
      <h3>Continue Learning</h3>
      <p class="muted">${next ? next.title : "Start from the first scenario."}</p>
      ${progressBar(progressPercent)}
      <div class="row mt-1">
        <a class="btn" href="${next ? `simulation.html?scenario_id=${next.id}` : "levels.html"}">Open Scenario</a>
        <a class="btn-secondary" href="levels.html">View Levels</a>
      </div>
    `;
  }

  if (certPanel) {
    if (data.certificate) {
      certPanel.innerHTML = `
        <h3>Certificate</h3>
        <p class="muted">You have earned a certificate.</p>
        <div class="pill completed">Earned</div>
        <p class="mt-2"><strong>Code:</strong> ${data.certificate.certificate_code}</p>
        <p><strong>Final Score:</strong> ${data.certificate.final_score}</p>
      `;
    } else {
      const percent = progressPercent;
      certPanel.innerHTML = `
        <h3>Certificate Progress</h3>
        <p class="muted">Complete all scenarios to earn your certificate.</p>
        ${progressBar(percent)}
        <p class="muted mt-1">${percent}% complete</p>
        <a class="btn mt-2" href="levels.html">Continue Learning</a>
      `;
    }
  }

  if (attemptsList) {
    attemptsList.innerHTML = "";
    const recentAttempts = Array.isArray(data.recent_attempts) ? data.recent_attempts : [];
    if (recentAttempts.length === 0) {
      attemptsList.innerHTML = "<li class='muted'>No attempts yet.</li>";
    } else {
      recentAttempts.forEach((a) => {
        const li = document.createElement("li");
        li.innerHTML = `
          <div class="space-between">
            <div>
              <strong>${a.scenario_title || "Unknown scenario"}</strong>
              <div class="muted">${new Date(a.created_at).toLocaleString()}</div>
            </div>
            <div class="pill ${a.passed ? "completed" : "locked"}">${a.score}</div>
          </div>
        `;
        attemptsList.appendChild(li);
      });
    }
  }

  let levels = [];
  try {
    const levelsData = await apiGet("/api/levels");
    levels = Array.isArray(levelsData.levels) ? levelsData.levels : [];
  } catch (levelsErr) {
    console.error('Failed to load levels:', levelsErr);
  }

  if (levelsList) {
    levelsList.innerHTML = "";
    levels.forEach((lvl) => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="space-between">
          <div>
            <div class="pill unlocked">Level ${lvl.order_num || "?"}</div>
            <h3 style="margin:6px 0;">${lvl.title || "Untitled level"}</h3>
            <div class="muted">${lvl.description || ""}</div>
            <div class="mt-1">${lvl.progress_percent || 0}% complete</div>
            <div class="progress-bar"><div class="progress-fill" style="width:${lvl.progress_percent || 0}%"></div></div>
          </div>
          <div>
            <a class="btn-ghost" href="levels.html">View</a>
          </div>
        </div>
      `;
      levelsList.appendChild(card);
    });
  }
}

loadDashboard().catch((err) => {
  console.error(err);
  alert("Failed to load dashboard");
});
