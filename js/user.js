import { getData, getKeys, initializeData, setData } from "./storage.js";
import { formatDate, getEmergencyAlert, logout, requireAuth, saveEmergencyAlert, uid } from "./common.js";
import { initTheme } from "./theme.js";

const keys = getKeys();
let currentUser = null;

function updateWelcome() {
  document.getElementById("welcomeName").textContent = currentUser.name;
  document.getElementById("userMeta").textContent = `${currentUser.flatNo} • Family`;

  const topbarName = document.getElementById("topbarName");
  const topbarMeta = document.getElementById("topbarMeta");
  if (topbarName) topbarName.textContent = currentUser.name;
  if (topbarMeta) topbarMeta.textContent = currentUser.flatNo;
}

function switchSection(sectionId) {
  document.querySelectorAll(".content-section").forEach((section) => section.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.remove("active"));
  document.getElementById(sectionId).classList.add("active");
  const nav = document.querySelector(`[data-target="${sectionId}"]`);
  if (nav) nav.classList.add("active");
}

function getPriorityClass(priority) {
  return `priority-${priority.toLowerCase()}`;
}

function getStatusClass(status) {
  return `status-${status.toLowerCase().replace(/\s+/g, "-")}`;
}

function renderComplaints() {
  const list = document.getElementById("myComplaintsList");
  const complaints = getData(keys.complaints, []).filter((item) => item.userId === currentUser.id);
  list.innerHTML = "";

  if (!complaints.length) {
    list.innerHTML = `<p class="muted">No complaints raised yet.</p>`;
    return;
  }

  complaints.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  complaints.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card complaint-card";
    card.innerHTML = `
      <div class="row space-between">
        <h4>${item.title}</h4>
        <span class="badge ${getPriorityClass(item.priority)}">${item.priority}</span>
      </div>
      <p>${item.description}</p>
      <div class="row space-between mt-8">
        <span class="badge ${getStatusClass(item.status)}">${item.status}</span>
        <small>${formatDate(item.createdAt)}</small>
      </div>
    `;
    list.appendChild(card);
  });
}

function setupComplaintForm() {
  const form = document.getElementById("complaintForm");
  const msg = document.getElementById("complaintMessage");
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const title = document.getElementById("complaintTitle").value.trim();
    const description = document.getElementById("complaintDescription").value.trim();
    const priority = document.getElementById("complaintPriority").value;
    if (!title || !description || !priority) {
      msg.textContent = "Please complete all complaint fields.";
      return;
    }

    const complaints = getData(keys.complaints, []);
    complaints.push({
      id: uid("c"),
      userId: currentUser.id,
      userName: currentUser.name,
      flatNo: currentUser.flatNo,
      title,
      description,
      priority,
      status: "Pending",
      createdAt: new Date().toISOString()
    });
    setData(keys.complaints, complaints);
    form.reset();
    msg.textContent = "Complaint submitted successfully.";
    renderComplaints();
  });
}

function renderNotifications() {
  const container = document.getElementById("notificationsList");
  const banner = document.getElementById("scrollBannerText");
  const notifications = getData(keys.notifications, []);
  container.innerHTML = "";

  if (!notifications.length) {
    container.innerHTML = `<p class="muted">No notifications available.</p>`;
    banner.textContent = "No announcements yet.";
    return;
  }

  notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  banner.textContent = notifications.map((n) => `${n.title}: ${n.message}`).join("   |   ");

  notifications.forEach((n) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <h4>${n.title}</h4>
      <p>${n.message}</p>
      <small>${formatDate(n.createdAt)}</small>
    `;
    container.appendChild(card);
  });
}

function renderHomeDashboard() {
  const complaints = getData(keys.complaints, []).filter((item) => item.userId === currentUser.id);
  const notifications = getData(keys.notifications, []);
  const voting = getData(keys.voting, { active: false, candidates: [], votes: [] });

  const kpiMyComplaints = document.getElementById("kpiMyComplaints");
  const kpiVotingStatus = document.getElementById("kpiVotingStatus");
  const kpiNotifications = document.getElementById("kpiNotifications");
  const latestAnnouncement = document.getElementById("latestAnnouncement");

  if (kpiMyComplaints) kpiMyComplaints.textContent = String(complaints.length);
  if (kpiVotingStatus) kpiVotingStatus.textContent = voting.active ? "Active" : "Closed";
  if (kpiNotifications) kpiNotifications.textContent = String(notifications.length);

  if (latestAnnouncement) {
    if (!notifications.length) {
      latestAnnouncement.textContent = "No announcements yet.";
    } else {
      const latest = notifications.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
      latestAnnouncement.textContent = `${latest.title}: ${latest.message}`;
    }
  }
}

function renderVoting() {
  const voting = getData(keys.voting, { active: false, candidates: [], votes: [] });
  const container = document.getElementById("votingArea");
  const resultWrap = document.getElementById("voteResults");
  const myVote = voting.votes.find((v) => v.userId === currentUser.id);

  if (!voting.active) {
    container.innerHTML = `<p class="muted">Voting is currently closed by admin.</p>`;
    renderVoteResults(voting);
    return;
  }

  if (myVote) {
    const candidate = voting.candidates.find((c) => c.id === myVote.candidateId);
    container.innerHTML = `<p class="success-text">You already voted for <strong>${candidate ? candidate.name : "a candidate"}</strong>.</p>`;
    renderVoteResults(voting);
    return;
  }

  container.innerHTML = `
    <h4>${voting.title || "Resident Voting"}</h4>
    <form id="voteForm" class="stack"></form>
    <button id="submitVoteBtn" class="btn primary mt-8">Submit Vote</button>
    <p id="voteMessage" class="message"></p>
  `;

  const voteForm = document.getElementById("voteForm");
  voting.candidates.forEach((candidate, index) => {
    const option = document.createElement("label");
    option.className = "vote-option";
    option.innerHTML = `
      <input type="radio" name="candidate" value="${candidate.id}" ${index === 0 ? "checked" : ""} />
      <span>${candidate.name}</span>
    `;
    voteForm.appendChild(option);
  });

  document.getElementById("submitVoteBtn").addEventListener("click", () => {
    const selected = document.querySelector('input[name="candidate"]:checked');
    const voteMessage = document.getElementById("voteMessage");
    if (!selected) {
      voteMessage.textContent = "Please select a candidate.";
      return;
    }
    voting.votes.push({
      userId: currentUser.id,
      candidateId: selected.value,
      votedAt: new Date().toISOString()
    });
    setData(keys.voting, voting);
    voteMessage.textContent = "Vote submitted successfully.";
    renderVoting();
  });

  // Keep results visible for all users while voting is active.
  if (resultWrap) renderVoteResults(voting);
}

function renderVoteResults(voting) {
  const resultWrap = document.getElementById("voteResults");
  const totalVotes = voting.votes.length || 1;
  resultWrap.innerHTML = "";

  voting.candidates.forEach((candidate) => {
    const count = voting.votes.filter((vote) => vote.candidateId === candidate.id).length;
    const percentage = Math.round((count / totalVotes) * 100);
    const row = document.createElement("div");
    row.className = "result-row";
    row.innerHTML = `
      <div class="row space-between">
        <span>${candidate.name}</span>
        <strong>${count} vote(s)</strong>
      </div>
      <div class="bar">
        <div class="fill" style="width:${percentage}%"></div>
      </div>
    `;
    resultWrap.appendChild(row);
  });
}

function renderEmergencyAlert() {
  const panel = document.getElementById("emergencyBanner");
  const alertData = getEmergencyAlert();
  if (!alertData) {
    panel.classList.add("hidden");
    return;
  }
  panel.classList.remove("hidden");
  panel.innerHTML = `
    <strong>Emergency Alert:</strong> ${alertData.message}
    <span class="ml-8">By ${alertData.userName} at ${formatDate(alertData.createdAt)}</span>
  `;
}

function setupEmergencyButton() {
  const btn = document.getElementById("emergencyBtn");
  btn.addEventListener("click", () => {
    const message = prompt("Enter emergency alert message:");
    if (!message || !message.trim()) return;
    saveEmergencyAlert(message.trim(), currentUser.name);
    renderEmergencyAlert();
    alert("Emergency alert sent to all dashboards.");
  });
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

  // Close the sidebar after navigating on mobile.
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => document.body.classList.remove("sidebar-open"));
  });
}

function setupLogout() {
  document.getElementById("logoutBtn").addEventListener("click", logout);
}

async function boot() {
  await initializeData();
  currentUser = requireAuth("family");
  if (!currentUser) return;

  initTheme();
  updateWelcome();
  setupSidebarToggle();
  setupNavigation();
  setupComplaintForm();
  setupEmergencyButton();
  setupLogout();
  renderComplaints();
  renderNotifications();
  renderVoting();
  renderEmergencyAlert();
  renderHomeDashboard();
}

boot().catch((err) => console.error(err));
