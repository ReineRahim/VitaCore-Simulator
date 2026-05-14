const pool = require('../db/pool');

/**
 * Initialize scenario progress for a user.
 * Idempotent: inserts missing rows and only unlocks starter scenarios that are still locked.
 * @param {number|string} userId
 * @param {object} client - optional mysql2 connection/pool with query method
 */
async function initializeUserProgress(userId, client = pool) {
  // Insert missing scenario progress rows as locked
  await client.query(
    `INSERT IGNORE INTO user_scenario_progress (user_id, scenario_id, status)
     SELECT ?, s.id, 'locked'
     FROM scenarios s`,
    [userId]
  );

  // Unlock scenarios without prerequisites, but only if currently locked
  await client.query(
    `UPDATE user_scenario_progress usp
     SET usp.status = 'unlocked'
     WHERE usp.user_id = ?
       AND usp.status = 'locked'
       AND NOT EXISTS (
         SELECT 1
         FROM scenario_prerequisites sp
         WHERE sp.scenario_id = usp.scenario_id
       )`,
    [userId]
  );
}

module.exports = { initializeUserProgress };