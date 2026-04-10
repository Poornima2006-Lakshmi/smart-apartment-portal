const KEYS = {
  initialized: "ams_initialized",
  users: "ams_users",
  complaints: "ams_complaints",
  notifications: "ams_notifications",
  voting: "ams_voting",
  session: "ams_session",
  emergency: "ams_emergency_alert"
};

async function fetchSeed(fileName) {
  const response = await fetch(`./data/${fileName}`);
  if (!response.ok) {
    throw new Error(`Unable to load seed file: ${fileName}`);
  }
  return response.json();
}

export async function initializeData() {
  if (localStorage.getItem(KEYS.initialized) === "true") return;

  const [users, complaints, notifications, voting] = await Promise.all([
    fetchSeed("users.json"),
    fetchSeed("complaints.json"),
    fetchSeed("notifications.json"),
    fetchSeed("voting.json")
  ]);

  localStorage.setItem(KEYS.users, JSON.stringify(users));
  localStorage.setItem(KEYS.complaints, JSON.stringify(complaints));
  localStorage.setItem(KEYS.notifications, JSON.stringify(notifications));
  localStorage.setItem(KEYS.voting, JSON.stringify(voting));
  localStorage.setItem(KEYS.initialized, "true");
}

export function getData(key, fallback = []) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : fallback;
}

export function setData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getKeys() {
  return KEYS;
}
