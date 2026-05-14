const pool = require('./pool');

async function ensureSchema() {
  try {
    await pool.query(`
      ALTER TABLE users
      ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user'
    `);
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') throw err;
  }

  await pool.query(`
    UPDATE users
    SET role = 'user'
    WHERE role IS NULL OR role = ''
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS grades (
      id INT AUTO_INCREMENT PRIMARY KEY,
      instructor_id INT NOT NULL,
      user_id INT NOT NULL,
      scenario_id INT NULL,
      grade DECIMAL(5,2) NOT NULL,
      feedback TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_grades_instructor FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_grades_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_grades_scenario FOREIGN KEY (scenario_id) REFERENCES scenarios(id) ON DELETE SET NULL
    )
  `);

  try {
    await pool.query(`CREATE INDEX idx_grades_user ON grades (user_id)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }

  try {
    await pool.query(`CREATE INDEX idx_grades_instructor ON grades (instructor_id)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      instructor_id INT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_conversation (user_id, instructor_id),
      CONSTRAINT fk_conversations_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_conversations_instructor FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  try {
    await pool.query(`CREATE INDEX idx_conversations_instructor ON conversations (instructor_id)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      conversation_id INT NOT NULL,
      sender_id INT NOT NULL,
      message_text TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
      CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  try {
    await pool.query(`CREATE INDEX idx_messages_conversation ON messages (conversation_id)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }

  try {
    await pool.query(`CREATE INDEX idx_messages_created_at ON messages (created_at)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS performance_summaries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      scenario_id INT NOT NULL,
      attempt_id INT NULL,
      completion_time_seconds INT,
      total_actions INT,
      wrong_actions INT,
      critical_mistakes INT,
      repeated_wrong_actions INT,
      help_requests INT,
      completed_critical_steps INT,
      total_critical_steps INT,
      final_score DECIMAL(5,2),
      passed BOOLEAN,
      action_order_quality DECIMAL(5,2),
      analysis_json JSON,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_perf_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_perf_scenario FOREIGN KEY (scenario_id) REFERENCES scenarios(id) ON DELETE CASCADE,
      CONSTRAINT fk_perf_attempt FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE SET NULL
    )
  `);

  try {
    await pool.query(`CREATE INDEX idx_perf_user ON performance_summaries (user_id)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }

  try {
    await pool.query(`CREATE INDEX idx_perf_scenario ON performance_summaries (scenario_id)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }

  try {
    await pool.query(`CREATE INDEX idx_perf_attempt ON performance_summaries (attempt_id)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS certificates (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      certificate_code VARCHAR(20) NOT NULL UNIQUE,
      final_score DECIMAL(5,2) NOT NULL,
      pdf_url VARCHAR(255),
      issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_certificates_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  try {
    await pool.query(`CREATE INDEX idx_certificates_user ON certificates (user_id)`);
  } catch (err) {
    if (err.code !== 'ER_DUP_KEYNAME') throw err;
  }
}

module.exports = { ensureSchema };