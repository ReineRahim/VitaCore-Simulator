import { apiGet, apiPost } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";
import { createUnityBridge } from "./unity-bridge.js";

requireAuth();
renderSidebar();

const currentUser = await hydrateLayout("simulation");

const params = new URLSearchParams(window.location.search);
const scenarioId = Number(params.get("scenario_id"));

if (!scenarioId) {
  alert("Missing scenario_id");
  window.location.href = "dashboard.html";
}

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
const profileEmail = document.getElementById("profile-email");
const content = document.getElementById("page-content");

content.innerHTML = `
  <div class="card hero-sim">
    <div>
      <div class="muted" id="sim-level">Scenario</div>
      <h2 id="sim-title">Loading...</h2>
      <p class="muted" id="sim-desc"></p>
      <div class="row mt-1">
        <span class="pill easy" id="sim-diff">Difficulty</span>
        <span class="pill unlocked" id="sim-status">Status</span>
      </div>
    </div>
    <div class="note">Instructor-supported training: ask real instructors for guidance during this simulation.</div>
  </div>

  <div class="sim-layout">
    <div class="sim-left">
      <div class="card unity-shell" id="unity-game-shell">
        <div class="space-between">
          <div>
            <div class="muted">Unity App</div>
            <h3>Simulation Launcher</h3>
          </div>
          <div class="pill locked" id="unity-status-pill">Ready</div>
        </div>

        <div class="unity-canvas" id="unity-canvas-host">
          <div class="unity-placeholder" id="unity-placeholder">
            <div class="spinner"></div>
            <p class="unity-title">VitaCore Unity Simulation</p>
            <p class="muted small">
              Click Start Simulation to open the Unity desktop simulation.
            </p>
          </div>
        </div>

        <div class="muted small" id="unity-loading-state">
          Ready to launch Unity app.
        </div>

        <button class="btn mt-1" id="start-unity-btn" type="button">
          Start Simulation
        </button>

        <button class="btn mt-1" id="finish-scenario-btn" type="button">
          I Finished the Scenario
        </button>

        <div id="finish-scenario-msg" class="mt-1"></div>
      </div>

      <div class="grid grid-2 sim-support">
        <div class="card">
          <h3>Simulation Status</h3>
          <div id="sim-status-details" class="muted">Loading...</div>
        </div>

        <div class="card">
          <h3>Current Objective</h3>
          <div id="sim-objective" class="muted">—</div>
        </div>

        <div class="card">
          <h3>Latest Action</h3>
          <div id="sim-latest-action" class="muted">No actions yet.</div>
        </div>

        <div class="card" id="submit-attempt-card">
          <h3>Submit Attempt</h3>
          <div id="sim-msg"></div>

          <form id="attempt-form" class="mt-1">
            <div class="row" style="gap:8px;">
              <div style="flex:1;">
                <label for="score">Score (0-100)</label>
                <input id="score" type="number" min="0" max="100" required>
              </div>

              <div>
                <label for="passed">Passed</label>
                <input id="passed" type="checkbox">
              </div>

              <div style="flex:1;">
                <label for="time_seconds">Time (sec, optional)</label>
                <input id="time_seconds" type="number" min="0">
              </div>
            </div>

            <button type="submit" class="mt-2">Submit Attempt</button>
          </form>
        </div>
      </div>
    </div>

    <div class="sim-right">
      <div class="card instructor-support">
        <div class="space-between">
          <div>
            <h3 class="mb-0">Instructor Support</h3>
            <div class="muted small">
              Ask for help, feedback, or clarification from an instructor.
            </div>
          </div>
        </div>

        <div class="note small" id="support-note">
          Mention this scenario when you message your instructor.
        </div>

        <div class="row mt-1" style="gap:8px;">
          <a class="btn" id="open-messages" href="messages.html">Message Instructor</a>
          <button class="btn-secondary" type="button" id="copy-context">
            Copy Scenario Context
          </button>
        </div>

        <div class="muted small">
          AI coach removed. Guidance now comes from instructors.
        </div>
      </div>

      <div class="card">
        <h3>Scenario Info</h3>
        <div id="sim-meta" class="muted"></div>

        <button class="btn-ghost mt-1" id="back-btn">
          ← Back to Dashboard
        </button>

        <button class="btn mt-1" id="demo-perf-btn" type="button">
          Send Demo Performance
        </button>
      </div>
    </div>
  </div>
`;

const titleEl = document.getElementById("sim-title");
const levelEl = document.getElementById("sim-level");
const descEl = document.getElementById("sim-desc");
const diffEl = document.getElementById("sim-diff");
const statusEl = document.getElementById("sim-status");
const msgEl = document.getElementById("sim-msg");
const submitAttemptCard = document.getElementById("submit-attempt-card");
const formEl = document.getElementById("attempt-form");
const scoreInput = document.getElementById("score");
const passedInput = document.getElementById("passed");
const timeInput = document.getElementById("time_seconds");
const backBtn = document.getElementById("back-btn");
const finishScenarioBtn = document.getElementById("finish-scenario-btn");
const finishScenarioMsg = document.getElementById("finish-scenario-msg");

const canShowManualSubmit = ["instructor", "admin"].includes(currentUser?.role);

if (!canShowManualSubmit && submitAttemptCard) {
  submitAttemptCard.remove();
}

const metaEl = document.getElementById("sim-meta");
const unityStatusPill = document.getElementById("unity-status-pill");
const unityLoadingState = document.getElementById("unity-loading-state");
const simStatusDetails = document.getElementById("sim-status-details");
const simObjective = document.getElementById("sim-objective");
const simLatestAction = document.getElementById("sim-latest-action");
const copyContextBtn = document.getElementById("copy-context");
const supportNote = document.getElementById("support-note");
const openMessages = document.getElementById("open-messages");
const demoPerfBtn = document.getElementById("demo-perf-btn");
const startUnityBtn = document.getElementById("start-unity-btn");

let scenarioData = null;
let progressData = null;
let scenarioStartedAt = null;

const PASSING_SCORE = 60;

const simState = {
  scenarioId,
  scenarioTitle: "",
  learningObjective: "",
  currentStep: "loading",
  actionsTaken: [],
  mistakesMade: [],
  scoreSoFar: null,
  selectedAction: "none",
  strengths: ["remained calm"],
  status: "locked",
  unityReady: true,
  unityConnected: false,
  loading: false,
  gameState: { phase: "launcher" },
  lastAction: null,
};

const unityBridge = createUnityBridge(simState, {
  onStateChange: renderSupportPanel,
  onUnityStatus: (text) => {
    if (unityLoadingState) unityLoadingState.textContent = text;
  },
});

function showMsg(text, ok = true) {
  if (!msgEl) return;

  msgEl.textContent = text;
  msgEl.className = ok ? "success" : "error";
}

function showFinishMsg(text, ok = true) {
  if (!finishScenarioMsg) return;

  finishScenarioMsg.textContent = text;
  finishScenarioMsg.className = ok ? "success" : "error";
}

function getElapsedSeconds() {
  if (!scenarioStartedAt) return 0;

  return Math.max(0, Math.round((Date.now() - scenarioStartedAt) / 1000));
}

function getStudentScore() {
  const score = Number(simState.scoreSoFar ?? 0);

  if (Number.isNaN(score)) {
    return 0;
  }

  return Math.max(0, Math.min(100, score));
}

async function submitFinishedScenario() {
  if (!finishScenarioBtn) return;

  try {
    finishScenarioBtn.disabled = true;
    finishScenarioBtn.textContent = "Saving...";
    showFinishMsg("Saving your completion and performance...", true);

    const elapsedSeconds = getElapsedSeconds();
    const calculatedScore = getStudentScore();
    const didPass = calculatedScore >= PASSING_SCORE;

    const attemptPayload = {
      scenario_id: Number(scenarioId),
      score: calculatedScore,
      passed: didPass,
      time_seconds: elapsedSeconds,
      details_json: {
        submitted_by_user: true,
        submission_type: "student_finished_button",
        scenario_title: scenarioData?.title || null,
        scenario_description: scenarioData?.description || null,
        elapsed_seconds: elapsedSeconds,
        score_source: "simState.scoreSoFar",
        passing_threshold: PASSING_SCORE,
        passed: didPass,
        submitted_at: new Date().toISOString(),
      },
    };

    console.log("Submitting attempt:", attemptPayload);

    const attemptRes = await apiPost("/api/attempts", attemptPayload);
    const unlocked = attemptRes.unlocked_scenarios || [];

    const performancePayload = {
      scenarioId: Number(scenarioId),
      completionTimeSeconds: elapsedSeconds,
      totalActions: simState.actionsTaken?.length || 0,
      wrongActions: simState.mistakesMade?.length || 0,
      criticalMistakes: 0,
      repeatedWrongActions: 0,
      helpRequests: 0,
      completedCriticalSteps: didPass ? 1 : 0,
      totalCriticalSteps: 1,
      finalScore: calculatedScore,
      passed: didPass,
      actionOrderQuality: calculatedScore / 100,
    };

    console.log("Submitting performance:", performancePayload);

    await apiPost("/api/performance", performancePayload);

    simState.scoreSoFar = calculatedScore;
    simState.currentStep = didPass ? "completed" : "failed";
    simState.status = didPass ? "completed" : "failed";
    simState.lastAction = didPass
      ? "User finished scenario and passed"
      : "User finished scenario but did not pass";

    renderSupportPanel();

    showFinishMsg(
      `Saved successfully. Score: ${calculatedScore}. Result: ${
        didPass ? "Passed" : "Failed"
      }. Newly unlocked: ${unlocked.join(", ") || "none"}.`,
      true
    );

    finishScenarioBtn.textContent = "Scenario Finished";

    setTimeout(() => {
      window.location.href = "performance.html";
    }, 1000);
  } catch (err) {
    console.error("Failed to submit finished scenario:", err);

    finishScenarioBtn.disabled = false;
    finishScenarioBtn.textContent = "I Finished the Scenario";

    showFinishMsg(err.message || "Failed to submit completion.", false);
  }
}

async function submitDemoPerformance() {
  const payload = {
    scenarioId,
    completionTimeSeconds: 420,
    totalActions: 18,
    wrongActions: 3,
    criticalMistakes: 0,
    repeatedWrongActions: 1,
    helpRequests: 1,
    completedCriticalSteps: 6,
    totalCriticalSteps: 7,
    finalScore: simState.scoreSoFar ?? 82,
    passed: Number(simState.scoreSoFar ?? 82) >= PASSING_SCORE,
    actionOrderQuality: 0.8,
  };

  const res = await apiPost("/api/performance", payload);
  alert("Performance submitted. Analysis: " + (res.analysis?.performanceLevel || "n/a"));
}

function renderUnityStatus() {
  if (!unityStatusPill) return;

  if (simState.unityConnected) {
    unityStatusPill.textContent = "Started";
    unityStatusPill.className = "pill completed";

    if (unityLoadingState) {
      unityLoadingState.textContent = "Unity simulation launched.";
    }
  } else if (simState.unityReady) {
    unityStatusPill.textContent = "Ready";
    unityStatusPill.className = "pill unlocked";

    if (unityLoadingState) {
      unityLoadingState.textContent = "Ready to launch Unity app.";
    }
  } else {
    unityStatusPill.textContent = "Not Ready";
    unityStatusPill.className = "pill locked";

    if (unityLoadingState) {
      unityLoadingState.textContent = "Unity launcher is not ready.";
    }
  }
}

function renderSupportPanel() {
  renderUnityStatus();

  if (simStatusDetails) {
    simStatusDetails.innerHTML = `
      <div>Status: ${simState.currentStep}</div>
      <div>Unity: ${simState.unityConnected ? "launched" : "not launched yet"}</div>
      <div>Score: ${simState.scoreSoFar ?? "—"}</div>
    `;
  }

  if (simObjective) {
    simObjective.textContent =
      simState.learningObjective || "Follow the scenario objective with safety-first steps.";
  }

  if (simLatestAction) {
    simLatestAction.textContent = simState.lastAction || "No actions yet.";
  }
}

async function loadScenario() {
  const data = await apiGet(`/api/scenarios/${scenarioId}`);

  scenarioData = data.scenario;
  progressData = data.progress;

  simState.scenarioTitle = data.scenario.title;
  simState.learningObjective = data.scenario.description || "Follow the scenario objective.";
  simState.currentStep = data.progress.status;
  simState.scoreSoFar = data.progress.best_score ?? null;
  simState.status = data.progress.status;
  simState.lastAction = "Scenario loaded";

  if (pageTitle) pageTitle.textContent = "Simulation";
  if (pageSubtitle) pageSubtitle.textContent = data.scenario.title;
  if (profileEmail) profileEmail.textContent = `${data.progress.status}`;

  if (titleEl) titleEl.textContent = data.scenario.title;
  if (descEl) descEl.textContent = data.scenario.description;

  if (levelEl) {
    levelEl.textContent = data.level_title
      ? data.level_title
      : `Level ${data.scenario.level_id || ""}`.trim();
  }

  if (diffEl) {
    diffEl.textContent = data.scenario.difficulty;
    diffEl.className = `pill ${data.scenario.difficulty.toLowerCase()}`;
  }

  if (statusEl) {
    statusEl.textContent = data.progress.status;
    statusEl.className = `pill ${data.progress.status}`;
  }

  if (metaEl) {
    metaEl.innerHTML = `
      <div>Estimated minutes: ${data.scenario.estimated_minutes || "—"}</div>
      <div>Progress: ${data.progress.status}</div>
      <div>Best score: ${data.progress.best_score || 0}</div>
    `;
  }

  if (supportNote) {
    supportNote.textContent = `Mention "${data.scenario.title}" when you message your instructor.`;
  }

  renderSupportPanel();
}

if (startUnityBtn) {
  startUnityBtn.addEventListener("click", async () => {
    try {
      if (!window.electronAPI) {
        alert("Open this page inside Electron, not the normal browser.");
        return;
      }

      startUnityBtn.disabled = true;
      startUnityBtn.textContent = "Starting...";

      if (!scenarioStartedAt) {
        scenarioStartedAt = Date.now();
      }

      if (unityLoadingState) {
        unityLoadingState.textContent = "Starting Unity simulation...";
      }

      if (unityStatusPill) {
        unityStatusPill.textContent = "Launching";
        unityStatusPill.className = "pill unlocked";
      }

      await window.electronAPI.startSimulation(scenarioId);

      simState.unityConnected = true;
      simState.currentStep = "simulation_started";
      simState.lastAction = "Unity simulation launched";

      startUnityBtn.textContent = "Simulation Started";

      renderSupportPanel();
    } catch (err) {
      console.error(err);

      startUnityBtn.disabled = false;
      startUnityBtn.textContent = "Start Simulation";

      if (unityLoadingState) {
        unityLoadingState.textContent = "Failed to launch Unity simulation.";
      }

      if (unityStatusPill) {
        unityStatusPill.textContent = "Failed";
        unityStatusPill.className = "pill locked";
      }

      alert("Failed to start Unity simulation.");
    }
  });
}

if (finishScenarioBtn) {
  finishScenarioBtn.addEventListener("click", () => {
    window.location.href = "performance.html";
  });
}

if (formEl) {
  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMsg("");

    try {
      const manualScore = Number(scoreInput.value || 0);
      const manualPassed = manualScore >= PASSING_SCORE;

      const payload = {
        scenario_id: Number(scenarioId),
        score: manualScore,
        passed: manualPassed,
        time_seconds: timeInput.value ? Number(timeInput.value) : 0,
        details_json: {
          submitted_by_user: false,
          submission_type: "manual_instructor_submit",
          passing_threshold: PASSING_SCORE,
          passed: manualPassed,
          submitted_at: new Date().toISOString(),
        },
      };

      const res = await apiPost("/api/attempts", payload);
      const unlocked = res.unlocked_scenarios || [];

      showMsg(
        `Saved. Score: ${manualScore}. Result: ${
          manualPassed ? "Passed" : "Failed"
        }. Newly unlocked: ${unlocked.join(", ") || "none"}.`,
        true
      );

      simState.scoreSoFar = payload.score;
      simState.lastAction = "Attempt submitted";

      renderSupportPanel();
    } catch (err) {
      showMsg(err.message, false);
    }
  });
}

if (backBtn) {
  backBtn.addEventListener("click", () => {
    window.location.href = "dashboard.html";
  });
}

if (copyContextBtn) {
  copyContextBtn.addEventListener("click", async () => {
    const summary = `${scenarioData?.title || "Scenario"} — ${
      scenarioData?.description || ""
    }`;

    try {
      await navigator.clipboard.writeText(summary);

      copyContextBtn.textContent = "Copied context";

      setTimeout(() => {
        copyContextBtn.textContent = "Copy Scenario Context";
      }, 2000);
    } catch (err) {
      console.warn("Clipboard not available", err);
    }
  });
}

if (openMessages) {
  openMessages.addEventListener("click", () => {
    openMessages.href = `messages.html?scenario=${encodeURIComponent(scenarioId)}`;
  });
}

if (demoPerfBtn) {
  demoPerfBtn.addEventListener("click", async () => {
    try {
      await submitDemoPerformance();
    } catch (err) {
      alert(err.message);
    }
  });
}

function mountUnityPlaceholder() {
  renderUnityStatus();

  if (unityLoadingState) {
    unityLoadingState.textContent = "Ready to launch Unity app.";
  }
}

mountUnityPlaceholder();

loadScenario().catch((err) => {
  console.error(err);
  showMsg("Failed to load scenario", false);
  showFinishMsg("Failed to load scenario", false);
});