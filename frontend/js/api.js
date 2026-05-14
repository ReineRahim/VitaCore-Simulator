const API_BASE = "http://127.0.0.1:5001/api";

function normalizeApiPath(path) {
  return path.startsWith("/api") ? path.slice(4) : path;
}

function getToken() {
  return localStorage.getItem("token");
}

function setToken(token) {
  localStorage.setItem("token", token);
}

function clearToken() {
  localStorage.removeItem("token");
}

async function apiGet(path) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${normalizeApiPath(path)}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

async function apiPost(path, body) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${normalizeApiPath(path)}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

export { API_BASE, getToken, setToken, clearToken, apiGet, apiPost };