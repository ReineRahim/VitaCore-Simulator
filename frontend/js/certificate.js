import { API_BASE, getToken, apiGet } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";

requireAuth();
renderSidebar();
await hydrateLayout("certificate");

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
if (pageTitle) pageTitle.textContent = "Certificate";
if (pageSubtitle) pageSubtitle.textContent = "View your completion certificate";

const content = document.getElementById("page-content");
if (content) {
  content.innerHTML = `
    <div class="card" id="cert-card"></div>
  `;
}

const certCard = document.getElementById("cert-card");

function progressBar(percent) {
  return `<div class="progress-bar"><div class="progress-fill" style="width:${percent}%"></div></div>`;
}

async function loadCert() {
  const [cert, dash] = await Promise.all([
    apiGet("/api/certificates/me"),
    apiGet("/api/dashboard"),
  ]);

  if (cert.certificate) {
    certCard.innerHTML = `
      <h2>Certificate Earned</h2>
      <p class="muted">Great job completing your training.</p>
      <div class="pill completed">Earned</div>
      <p class="mt-2"><strong>Code:</strong> ${cert.certificate.certificate_code}</p>
      <p><strong>Final Score:</strong> ${cert.certificate.final_score}</p>
      <p><strong>Issued:</strong> ${new Date(cert.certificate.issued_at).toLocaleString()}</p>
      <button class="btn" id="download-pdf-btn">Download Certificate PDF</button>
    `;

    // Add download handler
    const downloadBtn = document.getElementById('download-pdf-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', async () => {
        try {
          downloadBtn.disabled = true;
          downloadBtn.textContent = 'Downloading...';

          const response = await fetch(`${API_BASE}/certificates/download`, {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${getToken()}`
            }
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to download certificate');
          }

          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `VitaCore_Certificate_${cert.certificate.certificate_code}.pdf`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);

          downloadBtn.textContent = 'Download PDF';
          downloadBtn.disabled = false;
        } catch (err) {
          console.error('Download error:', err);
          alert(`Download failed: ${err.message}`);
          downloadBtn.textContent = 'Download PDF';
          downloadBtn.disabled = false;
        }
      });
    }
  } else {
    const percent = dash.scores.overall_progress_percent;
    certCard.innerHTML = `
      <h2>Not yet eligible</h2>
      <p class="muted">Complete all ${dash.counts.total_scenarios} scenarios to earn a certificate.</p>
      ${progressBar(percent)}
      <p class="muted mt-1">${percent}% complete</p>
      <a class="btn mt-2" href="levels.html">Keep Learning</a>
    `;
  }
}

loadCert().catch((err) => {
  console.error(err);
  alert("Failed to load certificate");
});
