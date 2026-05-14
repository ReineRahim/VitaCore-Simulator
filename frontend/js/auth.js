import { apiPost, setToken } from "./api.js";

// Helper to show error text
function showError(el, msg) {
  el.textContent = msg || "";
  el.style.display = msg ? "block" : "none";
}

// Register form handling
const registerForm = document.getElementById("register-form");
if (registerForm) {
  const errorEl = document.getElementById("register-error");
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showError(errorEl, "");
    const formData = new FormData(registerForm);
    const payload = {
      full_name: formData.get("full_name"),
      role: formData.get("role"),
      email: formData.get("email"),
      password: formData.get("password"),
    };
    try {
      await apiPost("/api/auth/register", payload);
      window.location.href = "login.html";
    } catch (err) {
      showError(errorEl, err.message);
    }
  });
}

// Login form handling
const loginForm = document.getElementById("login-form");
if (loginForm) {
  const errorEl = document.getElementById("login-error");
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showError(errorEl, "");
    const formData = new FormData(loginForm);
    const payload = {
      email: formData.get("email"),
      password: formData.get("password"),
    };
    try {
      const data = await apiPost("/api/auth/login", payload);
      setToken(data.token);
      window.location.href = "dashboard.html";
    } catch (err) {
      showError(errorEl, err.message);
    }
  });
}