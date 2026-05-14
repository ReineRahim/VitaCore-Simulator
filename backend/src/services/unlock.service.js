const pool = require("../db/pool");

// Unlock scenarios whose prerequisites are all completed for the user.
// Idempotent; never downgrades.
async function unlockEligibleScenarios(userId, client = pool) {
  // Ensure progress rows exist
  await client.query(
    `
    INSERT IGNORE INTO user_scenario_progress (user_id, scenario_id, status)
    SELECT ?, s.id, 'locked'
    FROM scenarios s
    `,
    [userId]
  );

  // Find which scenarios are eligible to be unlocked
  const [rowsToUnlock] = await client.query(
    `
    SELECT usp.scenario_id
    FROM user_scenario_progress usp
    WHERE usp.user_id = ?
      AND usp.status = 'locked'
      AND NOT EXISTS (
        SELECT 1
        FROM scenario_prerequisites sp
        WHERE sp.scenario_id = usp.scenario_id
          AND NOT EXISTS (
            SELECT 1
            FROM user_scenario_progress prereq
            WHERE prereq.user_id = ?
              AND prereq.scenario_id = sp.required_scenario_id
              AND prereq.status = 'completed'
          )
      )
    `,
    [userId, userId]
  );

  const scenarioIds = rowsToUnlock.map((r) => r.scenario_id);

  if (scenarioIds.length === 0) {
    return [];
  }

  // MySQL does not allow updating a table while reading from it in the same subquery.
  // So we first SELECT eligible scenario IDs, then UPDATE by those IDs.
  await client.query(
    `
    UPDATE user_scenario_progress
    SET status = 'unlocked'
    WHERE user_id = ?
      AND status = 'locked'
      AND scenario_id IN (?)
    `,
    [userId, scenarioIds]
  );

  return scenarioIds;
}

module.exports = { unlockEligibleScenarios };