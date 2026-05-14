import { apiGet } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";

requireAuth();
renderSidebar();
await hydrateLayout("search");

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
if (pageTitle) pageTitle.textContent = "Learn Search";
if (pageSubtitle) pageSubtitle.textContent = "Search first-aid learning resources";

const content = document.getElementById("page-content");
if (content) {
  content.innerHTML = `
    <div class="card">
      <h3>Learn Search</h3>
      <p class="muted">Search for first-aid and health learning concepts directly in VitaCore.</p>
      <form id="search-form" class="row" style="gap:10px; flex-wrap:wrap; margin-top:16px;">
        <input id="search-input" type="text" placeholder="Enter a search query" style="flex:1; min-width:220px;" />
        <button class="btn" id="search-button" type="submit">Search</button>
      </form>
      <div class="muted small mt-2">For emergencies, contact local emergency services immediately.</div>
    </div>
    <div id="search-status" class="mt-3"></div>
    <div id="search-tabs" class="mt-3" style="display:none;">
      <div class="row" style="gap:10px; border-bottom:1px solid #ddd; padding-bottom:8px;">
        <button class="tab-btn active" data-tab="articles">Articles</button>
        <button class="tab-btn" data-tab="images">Images</button>
        <button class="tab-btn" data-tab="videos">Videos</button>
      </div>
    </div>
    <div id="search-results" class="mt-3"></div>
  `;
}

const form = document.getElementById("search-form");
const input = document.getElementById("search-input");
const status = document.getElementById("search-status");
const tabs = document.getElementById("search-tabs");
const resultsContainer = document.getElementById("search-results");
let currentResults = { articles: [], images: [], videos: [] };
let activeTab = 'articles';

function renderStatus(message, type = "info") {
  if (!status) return;
  if (!message) {
    status.innerHTML = "";
    return;
  }
  status.innerHTML = `<div class="note ${type === 'error' ? 'error' : 'muted'}">${message}</div>`;
}

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  renderResults(tab);
}

function renderResults(tab) {
  if (!resultsContainer) return;
  const results = currentResults[tab] || [];
  if (results.length === 0) {
    resultsContainer.innerHTML = `<div class="card">No ${tab} found. Try a different query.</div>`;
    return;
  }

  if (tab === 'images') {
    resultsContainer.innerHTML = results
      .map((item) => `
        <div class="image-card">
          <img src="${item.thumbnail || '/placeholder.png'}" alt="${item.title}" class="result-thumb" />
          <div class="image-overlay">
            <a class="link" href="${item.link}" target="_blank" rel="noopener noreferrer">${item.title}</a>
          </div>
        </div>
      `)
      .join("");
  } else {
    resultsContainer.innerHTML = results
      .map((item) => `
        <div class="card search-result">
          ${item.thumbnail ? `<img src="${item.thumbnail}" alt="Result thumbnail" class="result-thumb" />` : ""}
          <div>
            <div class="muted small">${item.displayLink || ''} ${item.trusted ? '<span class="pill completed">Trusted</span>' : ''}</div>
            <a class="link" href="${item.link}" target="_blank" rel="noopener noreferrer"><h3>${item.title}</h3></a>
            <p class="muted">${item.snippet || ''}</p>
          </div>
        </div>
      `)
      .join("");
  }
}

async function performSearch(query) {
  if (!query.trim()) {
    renderStatus("Please enter a search query.", "error");
    return;
  }
  if (query.length > 100) {
    renderStatus("Query must be 100 characters or less.", "error");
    return;
  }

  renderStatus("Searching...");
  if (tabs) tabs.style.display = 'none';
  if (resultsContainer) resultsContainer.innerHTML = "";

  try {
    const data = await apiGet(`/api/search?q=${encodeURIComponent(query)}`);
    currentResults = data.results || { articles: [], images: [], videos: [] };

    // Check if backend returned a message (no safe results)
    if (data.message) {
      if (tabs) tabs.style.display = 'none';
      if (resultsContainer) resultsContainer.innerHTML = `<div class="card">${data.message}</div>`;
      renderStatus("Search completed.");
      return;
    }

    if (tabs) tabs.style.display = 'block';
    switchTab('articles');
    renderStatus(`Found ${currentResults.articles.length} articles, ${currentResults.images.length} images, ${currentResults.videos.length} videos.`);
  } catch (err) {
    console.error('Search error:', err);
    renderStatus("Unable to complete search at this time. Please try again later.", "error");
  }
}

if (form && input) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    performSearch(input.value || "");
  });
}

if (tabs) {
  tabs.addEventListener("click", (event) => {
    if (event.target.classList.contains('tab-btn')) {
      switchTab(event.target.dataset.tab);
    }
  });
}
