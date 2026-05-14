import { apiGet, clearToken, getToken } from "./api.js";

let cachedUser = null;

// Redirect to login if no token is found in localStorage
export function requireAuth() {
  if (!getToken()) {
    window.location.href = "login.html";
  }
}

// Render the main app shell with sidebar navigation and content area
export function renderSidebar() {
  const shell = document.getElementById("app-shell");
  if (!shell) return;
  shell.innerHTML = `
    <div class="sidebar">
      <div class="brand">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><rect x="10" y="4" width="4" height="16" fill="#c8102e"/><rect x="4" y="10" width="16" height="4" fill="#c8102e"/></svg>
        <div>
          <h2>VitaCore</h2>
          <span>First Aid Learning</span>
        </div>
      </div>
      <div class="nav" id="nav-links"></div>
    </div>
    <div class="main">
      <div class="topbar">
        <div class="title">
          <h1 id="page-title">VitaCore</h1>
          <div class="subtitle" id="page-subtitle"></div>
        </div>
        <div class="profile-chip" id="profile-chip">
          <span class="dot"></span>
          <span id="profile-email">Loading...</span>
        </div>
      </div>
      <div id="page-content"></div>
    </div>
  `;
}

// Generate navigation menu based on user role (instructor vs learner)
function navConfigForRole(role) {
  if (role === "instructor") {
    return [
      { key: "dashboard", label: "Dashboard", href: "dashboard.html" },
      { key: "messages", label: "Messages", href: "messages.html" },
      { key: "grades", label: "Grade Users", href: "grades.html" },
      { key: "performance", label: "Performance", href: "performance.html" },
      { key: "levels", label: "Levels", href: "levels.html" },
      { key: "logout", label: "Logout", href: "#", logout: true },
    ];
  }
  return [
    { key: "dashboard", label: "Dashboard", href: "dashboard.html" },
    { key: "search", label: "Learn Search", href: "search.html" },
    { key: "levels", label: "Levels", href: "levels.html" },
    { key: "attempts", label: "Attempts", href: "attempts.html" },
    { key: "certificate", label: "Certificate", href: "certificate.html" },
    { key: "performance", label: "Performance", href: "performance.html" },
    { key: "grades", label: "My Grades", href: "grades.html" },
    { key: "messages", label: "Messages", href: "messages.html" },
    { key: "simulation", label: "Simulation", href: "levels.html" },
    { key: "logout", label: "Logout", href: "#", logout: true },
  ];
}

// Populate navigation menu with role-specific links and highlight active page
function renderNavLinks(role, activeKey) {
  const nav = document.getElementById("nav-links");
  if (!nav) return;
  nav.innerHTML = "";
  navConfigForRole(role).forEach((item) => {
    const a = document.createElement("a");
    a.dataset.nav = item.key;
    a.href = item.href;
    a.textContent = item.label;
    if (item.key === activeKey) a.classList.add("active");
    if (item.logout) a.id = "nav-logout";
    nav.appendChild(a);
  });
}

export function setupNav(activeKey) {
  const navLinks = document.querySelectorAll(".nav a");
  navLinks.forEach((link) => {
    if (link.dataset.nav === activeKey) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });

  const logoutLink = document.getElementById("nav-logout");
  if (logoutLink) {
    logoutLink.addEventListener("click", (e) => {
      e.preventDefault();
      clearToken();
      cachedUser = null;
      window.location.href = "login.html";
    });
  }
}

export async function getCurrentUser(force = false) {
  if (!getToken()) return null;
  if (cachedUser && !force) return cachedUser;
  const data = await apiGet("/api/auth/me");
  cachedUser = data.user;
  return cachedUser;
}

export async function hydrateLayout(activeKey) {
  const user = await getCurrentUser();
  renderNavLinks(user?.role || "user", activeKey);
  setupNav(activeKey);
  const chip = document.getElementById("profile-email");
  if (chip && user) {
    chip.textContent = `${user.full_name} (${user.role})`;
  }
  return user;
}
