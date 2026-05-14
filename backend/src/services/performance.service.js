const pool = require("../db/pool");
const { buildAnalysis } = require("./performanceAnalysis.service");

async function createPerformanceSummary(payload, userId) {

  console.log("PERFORMANCE PAYLOAD:", payload);
  console.log("MISTAKES:", payload.mistakes);
  console.log("WRONG ACTIONS:", payload.wrongActions);
  console.log("WEAKNESSES:", payload.weaknessesText);
  const baseAnalysis = buildAnalysis(payload);

  const {
    scenarioId,
    attemptId = null,
    completionTimeSeconds = null,
    totalActions = null,
    wrongActions = null,
    criticalMistakes = null,
    repeatedWrongActions = null,
    helpRequests = null,
    completedCriticalSteps = null,
    totalCriticalSteps = null,
    finalScore = null,
    passed = null,
    actionOrderQuality = null,

    mistakes = null,
    strengthsText = null,
    weaknessesText = null,
    summaryText = null,
  } = payload;

  const unityStrengths = strengthsText
    ? strengthsText.split("|").map((s) => s.trim()).filter(Boolean)
    : [];

  const unityWeaknesses = weaknessesText
    ? weaknessesText.split("|").map((s) => s.trim()).filter(Boolean)
    : [];

  const mistakeCount =
    mistakes !== null && mistakes !== undefined
      ? Number(mistakes)
      : wrongActions !== null && wrongActions !== undefined
      ? Number(wrongActions)
      : 0;

  const analysis = {
    ...baseAnalysis,
    mistakes: mistakeCount,
    strengths: unityStrengths.length ? unityStrengths : baseAnalysis.strengths || [],
    weaknesses: unityWeaknesses.length ? unityWeaknesses : baseAnalysis.weaknesses || [],
    summaryText: summaryText || baseAnalysis.summaryText || "",
  };

  const [insertResult] = await pool.query(
    `INSERT INTO performance_summaries (
      user_id, scenario_id, attempt_id, completion_time_seconds, total_actions,
      wrong_actions, critical_mistakes, repeated_wrong_actions, help_requests,
      completed_critical_steps, total_critical_steps, final_score, passed,
      action_order_quality, analysis_json, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
    )`,
    [
      userId,
      scenarioId,
      attemptId,
      completionTimeSeconds,
      totalActions,
      mistakeCount,
      criticalMistakes,
      repeatedWrongActions,
      helpRequests,
      completedCriticalSteps,
      totalCriticalSteps,
      finalScore,
      passed,
      actionOrderQuality,
      JSON.stringify(analysis),
    ]
  );

  const summaryId = insertResult.insertId;

  const [rows] = await pool.query(
    `SELECT *
     FROM performance_summaries
     WHERE id = ?`,
    [summaryId]
  );

  return { summary: rows[0], analysis };
}

async function listForUser(userId) {
  const [rows] = await pool.query(
    `SELECT ps.*, s.title AS scenario_title
     FROM performance_summaries ps
     JOIN scenarios s ON s.id = ps.scenario_id
     WHERE ps.user_id = ?
     ORDER BY ps.created_at DESC`,
    [userId]
  );

  return rows;
}

async function listForUserAsInstructor(userId) {
  return listForUser(userId);
}

async function getByAttempt(attemptId) {
  const [rows] = await pool.query(
    `SELECT ps.*, s.title AS scenario_title
     FROM performance_summaries ps
     JOIN scenarios s ON s.id = ps.scenario_id
     WHERE ps.attempt_id = ?
     LIMIT 1`,
    [attemptId]
  );

  return rows[0] || null;
}

async function getLatestForUserScenario(userId, scenarioId) {
  const [rows] = await pool.query(
    `SELECT ps.*, s.title AS scenario_title
     FROM performance_summaries ps
     JOIN scenarios s ON s.id = ps.scenario_id
     WHERE ps.user_id = ? AND ps.scenario_id = ?
     ORDER BY ps.created_at DESC
     LIMIT 1`,
    [userId, scenarioId]
  );

  return rows[0] || null;
}

module.exports = {
  createPerformanceSummary,
  listForUser,
  listForUserAsInstructor,
  getByAttempt,
  getLatestForUserScenario,
};