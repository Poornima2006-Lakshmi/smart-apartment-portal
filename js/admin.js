import { getData, getKeys, initializeData, setData } from "./storage.js";
import { formatDate, getEmergencyAlert, logout, requireAuth, uid } from "./common.js";
import { initTheme } from "./theme.js";

const keys = getKeys();
let currentUser = null;

function updateProfile() {
  document.getElementById("adminName").textContent = currentUser.name;
  const topbarName = document.getElementById("topbarAdminName");
  if (topbarName) topbarName.textContent = currentUser.name;
}

function switchSection(sectionId) {
  document.querySelectorAll(".content-section").forEach((section) => section.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.remove("active"));
  document.getElementById(sectionId).classList.add("active");
  const nav = document.querySelector(`[data-target="${sectionId}"]`);
  if (nav) nav.classList.add("active");
}

function priorityClass(priority) {
  return `priority-${priority.toLowerCase()}`;
}

function statusClass(status) {
  return `status-${status.toLowerCase().replace(/\s+/g, "-")}`;
}

function renderComplaints() {
  const list = document.getElementById("allComplaints");
  const complaints = getData(keys.complaints, []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  list.innerHTML = "";
  if (!complaints.length) {
    list.innerHTML = `<p class="muted">No complaints found.</p>`;
    return;
  }

  complaints.forEach((item) => {
    const card = document.createElement("article");
    card.className = `card complaint-card ${item.priority === "High" ? "high-priority" : ""}`;
    card.innerHTML = `
      <div class="row space-between">
        <h4>${item.title}</h4>
        <span class="badge ${priorityClass(item.priority)}">${item.priority}</span>
      </div>
      <p>${item.description}</p>
      <div class="row gap-8 mt-8">
        <small><strong>User:</strong> ${item.userName}</small>
        <small><strong>Flat:</strong> ${item.flatNo}</small>
      </div>
      <div class="row space-between mt-8">
        <select class="status-select" data-id="${item.id}">
          <option ${item.status === "Pending" ? "selected" : ""}>Pending</option>
          <option ${item.status === "In Progress" ? "selected" : ""}>In Progress</option>
          <option ${item.status === "Resolved" ? "selected" : ""}>Resolved</option>
        </select>
        <span class="badge ${statusClass(item.status)}">${item.status}</span>
      </div>
      <small>${formatDate(item.createdAt)}</small>
    `;
    list.appendChild(card);
  });

  document.querySelectorAll(".status-select").forEach((select) => {
    select.addEventListener("change", () => {
      const complaintId = select.dataset.id;
      const complaintsData = getData(keys.complaints, []);
      const found = complaintsData.find((item) => item.id === complaintId);
      if (!found) return;
      found.status = select.value;
      setData(keys.complaints, complaintsData);
      renderComplaints();
    });
  });
}

function renderAdminHome() {
  const complaints = getData(keys.complaints, []);
  const voting = getData(keys.voting, { active: false, candidates: [], votes: [] });
  const highPriority = complaints.filter((c) => c.priority === "High").length;

  const kpiTotalComplaints = document.getElementById("kpiTotalComplaints");
  const kpiHighPriority = document.getElementById("kpiHighPriority");
  const kpiAdminVoting = document.getElementById("kpiAdminVoting");
  const kpiTotalVotes = document.getElementById("kpiTotalVotes");

  if (kpiTotalComplaints) kpiTotalComplaints.textContent = String(complaints.length);
  if (kpiHighPriority) kpiHighPriority.textContent = String(highPriority);
  if (kpiAdminVoting) kpiAdminVoting.textContent = voting.active ? "Active" : "Inactive";
  if (kpiTotalVotes) kpiTotalVotes.textContent = String(voting.votes.length);
}

function renderNotifications() {
  const list = document.getElementById("adminNotificationsList");
  const notifications = getData(keys.notifications, []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  list.innerHTML = "";
  if (!notifications.length) {
    list.innerHTML = `<p class="muted">No announcements added.</p>`;
    return;
  }

  notifications.forEach((n) => {
    const row = document.createElement("article");
    row.className = "card";
    row.innerHTML = `
      <div class="row space-between">
        <div>
          <h4>${n.title}</h4>
          <p>${n.message}</p>
          <small>${formatDate(n.createdAt)}</small>
        </div>
        <button class="btn danger delete-notification" data-id="${n.id}">Delete</button>
      </div>
    `;
    list.appendChild(row);
  });

  document.querySelectorAll(".delete-notification").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const current = getData(keys.notifications, []);
      const updated = current.filter((n) => n.id !== id);
      setData(keys.notifications, updated);
      renderNotifications();
    });
  });
}

function setupNotificationForm() {
  const form = document.getElementById("notificationForm");
  const message = document.getElementById("notificationMessage");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("notificationTitle").value.trim();
    const text = document.getElementById("notificationText").value.trim();
    if (!title || !text) {
      message.textContent = "Fill in title and message.";
      return;
    }
    const data = getData(keys.notifications, []);
    data.push({ id: uid("n"), title, message: text, createdAt: new Date().toISOString() });
    setData(keys.notifications, data);
    form.reset();
    message.textContent = "Announcement added.";
    renderNotifications();
  });
}

function renderVotingPanel() {
  const voting = getData(keys.voting, { active: false, title: "", candidates: [], votes: [] });
  const statusEl = document.getElementById("votingStatus");
  const candidateList = document.getElementById("candidateList");
  statusEl.textContent = voting.active ? "Active" : "Inactive";
  statusEl.className = `badge ${voting.active ? "status-in-progress" : "status-pending"}`;
  candidateList.innerHTML = "";
  voting.candidates.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = c.name;
    candidateList.appendChild(li);
  });
  renderVotingResults(voting);
}

function renderVotingResults(voting) {
  const results = document.getElementById("adminVoteResults");
  results.innerHTML = "";
  const totalVotes = voting.votes.length || 1;
  voting.candidates.forEach((candidate) => {
    const voteCount = voting.votes.filter((v) => v.candidateId === candidate.id).length;
    const percentage = Math.round((voteCount / totalVotes) * 100);
    const card = document.createElement("div");
    card.className = "result-row";
    card.innerHTML = `
      <div class="row space-between">
        <span>${candidate.name}</span>
        <strong>${voteCount} votes</strong>
      </div>
      <div class="bar"><div class="fill" style="width:${percentage}%"></div></div>
    `;
    results.appendChild(card);
  });
}

function setupVotingControls() {
  const form = document.getElementById("votingForm");
  const toggleBtn = document.getElementById("toggleVotingBtn");
  const resetBtn = document.getElementById("resetVotesBtn");
  const message = document.getElementById("votingMessage");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("voteTitle").value.trim();
    const names = document.getElementById("candidateNames").value.split(",").map((name) => name.trim()).filter(Boolean);
    if (!title || names.length < 2) {
      message.textContent = "Add title and at least two candidates.";
      return;
    }
    const voting = getData(keys.voting, { active: false, candidates: [], votes: [] });
    voting.title = title;
    voting.candidates = names.map((name) => ({ id: uid("cand"), name }));
    voting.votes = [];
    setData(keys.voting, voting);
    message.textContent = "Voting candidates updated.";
    renderVotingPanel();
  });

  toggleBtn.addEventListener("click", () => {
    const voting = getData(keys.voting, { active: false, candidates: [], votes: [] });
    voting.active = !voting.active;
    setData(keys.voting, voting);
    renderVotingPanel();
  });

  resetBtn.addEventListener("click", () => {
    const voting = getData(keys.voting, { active: false, candidates: [], votes: [] });
    voting.votes = [];
    setData(keys.voting, voting);
    renderVotingPanel();
  });
}

function renderEmergencyAlert() {
  const panel = document.getElementById("emergencyPanel");
  const alertData = getEmergencyAlert();
  if (!alertData) {
    panel.classList.add("hidden");
    return;
  }
  panel.classList.remove("hidden");
  panel.innerHTML = `
    <strong>Emergency:</strong> ${alertData.message}
    <span class="ml-8">Raised by ${alertData.userName} at ${formatDate(alertData.createdAt)}</span>
  `;
}

function setupNavigation() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchSection(btn.dataset.target));
  });

  document.querySelectorAll(".nav-shortcut").forEach((btn) => {
    btn.addEventListener("click", () => switchSection(btn.dataset.target));
  });
}

function setupSidebarToggle() {
  const toggle = document.getElementById("sidebarToggle");
  if (!toggle) return;
  toggle.addEventListener("click", () => {
    document.body.classList.toggle("sidebar-open");
  });

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => document.body.classList.remove("sidebar-open"));
  });
}

function setupLogout() {
  document.getElementById("logoutBtn").addEventListener("click", logout);
}

async function boot() {
  await initializeData();
  currentUser = requireAuth("admin");
  if (!currentUser) return;
  initTheme();
  updateProfile();
  setupSidebarToggle();
  setupNavigation();
  setupNotificationForm();
  setupVotingControls();
  setupLogout();
  renderComplaints();
  renderNotifications();
  renderVotingPanel();
  renderEmergencyAlert();
  renderAdminHome();
}

boot().catch((err) => console.error(err));
