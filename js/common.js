import { getData, getKeys, setData } from "./storage.js";

export function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

export function uid(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export function getCurrentUser() {
  const keys = getKeys();
  return getData(keys.session, null);
}

export function requireAuth(expectedRole) {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = "./login.html";
    return null;
  }
  if (expectedRole && user.role !== expectedRole) {
    window.location.href = user.role === "admin" ? "./admin-dashboard.html" : "./user-dashboard.html";
    return null;
  }
  return user;
}

export function logout() {
  const keys = getKeys();
  localStorage.removeItem(keys.session);
  window.location.href = "./login.html";
}

export function saveEmergencyAlert(message, userName) {
  const keys = getKeys();
  setData(keys.emergency, {
    message,
    userName,
    createdAt: new Date().toISOString()
  });
}

export function getEmergencyAlert() {
  const keys = getKeys();
  return getData(keys.emergency, null);
}
