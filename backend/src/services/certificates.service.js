const crypto = require('crypto');
const pool = require('../db/pool');

function generateCertificateCode() {
  const rand = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `VITA-${rand}`;
}

async function getOrIssueCertificate(userId, client) {
  const db = client || pool;

  // Return existing certificate if present
  const [existingRows] = await db.query(
    'SELECT id, user_id, certificate_code, final_score, pdf_url, issued_at FROM certificates WHERE user_id = ?',
    [userId]
  );

  if (existingRows.length > 0) {
    return existingRows[0];
  }

  // Check eligibility
  const [totalRows] = await db.query(
    'SELECT COUNT(*) AS total FROM scenarios'
  );

  const total = Number(totalRows[0].total || 0);
  if (total === 0) {
    return null;
  }

  const [completedRows] = await db.query(
    `SELECT COUNT(*) AS completed
     FROM user_scenario_progress
     WHERE user_id = ? AND status = 'completed'`,
    [userId]
  );

  const completed = Number(completedRows[0].completed || 0);
  if (completed !== total) {
    return null;
  }

  const [scoreRows] = await db.query(
    `SELECT ROUND(AVG(best_score)) AS final_score
     FROM user_scenario_progress
     WHERE user_id = ?`,
    [userId]
  );

  let finalScore = Number(scoreRows[0].final_score || 0);
  if (finalScore < 0) finalScore = 0;
  if (finalScore > 100) finalScore = 100;

  const code = generateCertificateCode();

  try {
    const [insertResult] = await db.query(
      `INSERT INTO certificates (user_id, certificate_code, final_score)
       VALUES (?, ?, ?)`,
      [userId, code, finalScore]
    );

    const certificateId = insertResult.insertId;

    const [insertedRows] = await db.query(
      `SELECT id, user_id, certificate_code, final_score, pdf_url, issued_at
       FROM certificates
       WHERE id = ?`,
      [certificateId]
    );

    return insertedRows[0] || null;
  } catch (err) {
    // If another request inserted the certificate first
    if (err.code === 'ER_DUP_ENTRY') {
      const [afterRows] = await db.query(
        'SELECT id, user_id, certificate_code, final_score, pdf_url, issued_at FROM certificates WHERE user_id = ?',
        [userId]
      );
      return afterRows[0] || null;
    }

    throw err;
  }
}

module.exports = { getOrIssueCertificate };