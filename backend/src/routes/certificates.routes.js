const express = require('express');
const PDFDocument = require('pdfkit');

const auth = require('../middleware/auth');
const { getOrIssueCertificate } = require('../services/certificates.service');
const pool = require('../db/pool');

const router = express.Router();

function sanitizeFilename(value) {
  return String(value)
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_')
    .replace(/__+/g, '_')
    .trim();
}

router.get('/me', auth, async (req, res) => {
  try {
    const cert = await getOrIssueCertificate(req.user.id);
    if (!cert) {
      return res.json({ eligible: false, certificate: null });
    }
    return res.json({ eligible: true, certificate: cert });
  } catch (err) {
    console.error('Get certificate error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Optional refresh endpoint to re-check eligibility
router.post('/refresh', auth, async (req, res) => {
  try {
    const cert = await getOrIssueCertificate(req.user.id);
    if (!cert) {
      return res.json({ eligible: false, certificate: null });
    }
    return res.json({ eligible: true, certificate: cert });
  } catch (err) {
    console.error('Refresh certificate error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Download certificate PDF
router.get('/download', auth, async (req, res) => {
  try {
    const cert = await getOrIssueCertificate(req.user.id);
    if (!cert) {
      return res.status(404).json({ error: 'Certificate not found. Complete all scenarios to earn your certificate.' });
    }

    const [userRows] = await pool.query(
      'SELECT full_name FROM users WHERE id = ?',
      [req.user.id]
    );
    if (userRows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const fullName = userRows[0].full_name;
    const safeFilename = sanitizeFilename(fullName) || 'VitaCore_Certificate';

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="VitaCore_Certificate_${safeFilename}.pdf"`);

    doc.pipe(res);

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;

    // Off-white background panel with subtle border
    doc.rect(30, 30, pageWidth - 60, pageHeight - 60)
      .fill('#fbf7f2')
      .stroke('#2b3e66');

    // Header logo and motto
    doc.fillColor('#d32f2f').fontSize(34).font('Helvetica-Bold');
    doc.text('VITACORE', 50, 50);
    doc.fontSize(18).fillColor('#2b3e66');
    doc.text('Learn. Respond. Save.', 50, 90);

    doc.fontSize(60).fillColor('#d32f2f').text('✚', pageWidth - 120, 45, { width: 80, align: 'right' });

    // Main certificate title
    doc.fontSize(44).fillColor('#2b3e66').font('Helvetica-Bold');
    doc.text('FIRST AID', 50, 150, { align: 'center', width: pageWidth - 100 });
    doc.fontSize(24).fillColor('#d32f2f');
    doc.text('ELITE RESPONDER', { align: 'center', width: pageWidth - 100 });

    // Certification text
    doc.moveDown(2);
    doc.fontSize(16).fillColor('#2b3e66').font('Helvetica');
    doc.text('This is to proudly certify', 50, doc.y, { align: 'center', width: pageWidth - 100 });

    doc.moveDown(1.2);
    doc.fontSize(28).font('Helvetica-Bold').fillColor('#000');
    doc.text(fullName, { align: 'center', width: pageWidth - 100 });

    doc.moveDown(1.2);
    doc.fontSize(16).font('Helvetica').fillColor('#2b3e66');
    doc.text('for the successful completion of the', { align: 'center', width: pageWidth - 100 });
    doc.text('VitaCore First Aid Training Program', { align: 'center', width: pageWidth - 100 });
    doc.text('and demonstrating the knowledge and skills', { align: 'center', width: pageWidth - 100 });
    doc.text('to respond with confidence and care.', { align: 'center', width: pageWidth - 100 });

    // Certificate details
    doc.moveDown(2);
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#000');
    doc.text(`Final Score: ${cert.final_score}%`, { align: 'center', width: pageWidth - 100 });
    doc.moveDown(0.5);
    doc.text(`Certificate Code: ${cert.certificate_code}`, { align: 'center', width: pageWidth - 100 });
    doc.moveDown(0.5);
    doc.text(`Issued Date: ${new Date(cert.issued_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })}`, { align: 'center', width: pageWidth - 100 });

    // Signature block
    doc.moveDown(3);
    doc.fontSize(28).fillColor('#2b3e66').font('Times-Italic');
    doc.text('VitaCore', 70, pageHeight - 200);
    doc.font('Helvetica').fontSize(12).fillColor('#666');
    doc.text('VitaCore Team', 70, pageHeight - 160);
    doc.text('Training Director', 70, pageHeight - 145);

    // Motto footer
    doc.fontSize(14).fillColor('#d32f2f').font('Helvetica-Bold');
    doc.text('Learn. Respond. Save.', 50, pageHeight - 70, { align: 'center', width: pageWidth - 100 });

    doc.end();

  } catch (err) {
    console.error('Download certificate error:', err);
    return res.status(500).json({ error: 'Failed to generate certificate PDF' });
  }
});

module.exports = router;
