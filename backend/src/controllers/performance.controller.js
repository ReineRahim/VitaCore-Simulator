const { createPerformanceSummary, listForUser, listForUserAsInstructor, getByAttempt, getLatestForUserScenario } = require('../services/performance.service');

function validatePayload(body) {
  const required = ['scenarioId'];
  for (const f of required) {
    if (body[f] === undefined || body[f] === null) return `${f} is required`;
  }
  return null;
}

async function create(req, res) {
  const missing = validatePayload(req.body || {});
  if (missing) return res.status(400).json({ error: missing });

  const payload = {
    scenarioId: Number(req.body.scenarioId),
    attemptId: req.body.attemptId ? Number(req.body.attemptId) : null,
    completionTimeSeconds: req.body.completionTimeSeconds ?? null,
    totalActions: req.body.totalActions ?? null,
    wrongActions: req.body.wrongActions ?? null,
    criticalMistakes: req.body.criticalMistakes ?? null,
    repeatedWrongActions: req.body.repeatedWrongActions ?? null,
    helpRequests: req.body.helpRequests ?? null,
    completedCriticalSteps: req.body.completedCriticalSteps ?? null,
    totalCriticalSteps: req.body.totalCriticalSteps ?? null,
    finalScore: req.body.finalScore ?? null,
    passed: req.body.passed ?? null,
    actionOrderQuality: req.body.actionOrderQuality ?? null,

    // Unity-specific narrative fields
    mistakes: req.body.mistakes ?? null,
    strengthsText: req.body.strengthsText ?? null,
    weaknessesText: req.body.weaknessesText ?? null,
    summaryText: req.body.summaryText ?? null,
  };

  try {
    const result = await createPerformanceSummary(payload, req.user.id);
    return res.status(201).json(result);
  } catch (err) {
    console.error('Create performance error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

async function getMine(req, res) {
  try {
    const rows = await listForUser(req.user.id);
    return res.json({ performances: rows });
  } catch (err) {
    console.error('Get my performance error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

async function getForUser(req, res) {
  const targetId = Number(req.params.userId);
  if (Number.isNaN(targetId)) return res.status(400).json({ error: 'Invalid user id' });
  if (req.user.role !== 'instructor') return res.status(403).json({ error: 'Instructor role required' });
  try {
    const rows = await listForUserAsInstructor(targetId);
    return res.json({ performances: rows });
  } catch (err) {
    console.error('Get user performance error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

async function getByAttemptId(req, res) {
  const attemptId = Number(req.params.attemptId);
  if (Number.isNaN(attemptId)) return res.status(400).json({ error: 'Invalid attempt id' });
  try {
    const row = await getByAttempt(attemptId);
    if (!row) return res.status(404).json({ error: 'Not found' });
    if (row.user_id !== req.user.id && req.user.role !== 'instructor') {
      return res.status(403).json({ error: 'Not allowed' });
    }
    return res.json({ performance: row });
  } catch (err) {
    console.error('Get performance by attempt error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

async function getLatestForUserScenarioHandler(req, res) {
  const targetId = Number(req.params.userId);
  const scenarioId = Number(req.query.scenarioId);
  if (Number.isNaN(targetId) || Number.isNaN(scenarioId)) {
    return res.status(400).json({ error: 'userId and scenarioId are required' });
  }
  if (req.user.role !== 'instructor') {
    return res.status(403).json({ error: 'Instructor role required' });
  }
  try {
    const row = await getLatestForUserScenario(targetId, scenarioId);
    if (!row) return res.status(404).json({ error: 'Not found' });
    return res.json({ performance: row });
  } catch (err) {
    console.error('Get latest performance error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

module.exports = {
  create,
  getMine,
  getForUser,
  getByAttemptId,
  getLatestForUserScenario: getLatestForUserScenarioHandler,
};
