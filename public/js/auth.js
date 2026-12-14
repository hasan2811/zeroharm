import { GATEWAY_ENDPOINT } from "./config.js";
import { CONTRACTORS, LOCATIONS } from "./data/master-data.js";
import { escapeHtml } from "./ui.js";

const SESSION_KEY = "zh_user_session";

export function getSavedUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw);
    if (!user || !user.email || !user.name || !user.role || !user.company || !user.location || !user.contact) {
      return null;
    }
    return user;
  } catch {
    return null;
  }
}

export function saveUserSession(user) {
  const safeUser = {
    email: String(user.email || "").trim(),
    name: String(user.name || "").trim(),
    role: String(user.role || "").trim(),
    company: String(user.company || "").trim(),
    location: String(user.location || "").trim(),
    contact: String(user.contact || "").trim(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
  return safeUser;
}

export function clearUserSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function populateProfileDropdowns() {
  const compEl = document.getElementById("profile_company");
  if (compEl) {
    compEl.innerHTML =
      `<option value="">-- Select Company --</option>` +
      CONTRACTORS.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  }
  const locEl = document.getElementById("profile_location");
  if (locEl) {
    locEl.innerHTML =
      `<option value="">-- Select Location --</option>` +
      LOCATIONS.map((l) => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join("");
  }
}

export async function loginRequest(email, password) {
  const res = await fetch(GATEWAY_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", email, password }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new Error((data && data.message) || "Gagal menghubungi server login.");
  }
  if (data.status !== "success") {
    throw new Error(data.message || "Email atau password salah.");
  }
  return data;
}

export async function completeProfileRequest(email, password, profile) {
  const res = await fetch(GATEWAY_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "completeProfile", email, password, profile }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new Error((data && data.message) || "Gagal menyimpan profil.");
  }
  if (data.status !== "success") {
    throw new Error(data.message || "Gagal menyimpan profil.");
  }
  return data;
}

export async function updateProfileRequest(email, profile) {
  const res = await fetch(GATEWAY_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "updateProfile", email, profile }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.status !== "success") {
    throw new Error((data && data.message) || "Failed to update profile.");
  }
  return data;
}
