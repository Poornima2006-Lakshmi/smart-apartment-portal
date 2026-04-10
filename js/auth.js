import { getData, getKeys, initializeData, setData } from "./storage.js";

const keys = getKeys();

function showMessage(el, text, isError = true) {
  el.textContent = text;
  el.className = isError ? "message error" : "message success";
}

function redirectByRole(role) {
  window.location.href = role === "admin" ? "./admin-dashboard.html" : "./user-dashboard.html";
}

function setupLogin() {
  const form = document.getElementById("loginForm");
  const messageEl = document.getElementById("loginMessage");

  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value.trim();

    const users = getData(keys.users, []);
    const user = users.find((u) => u.email.toLowerCase() === email && u.password === password);

    if (!user) {
      showMessage(messageEl, "Invalid email or password.");
      return;
    }

    setData(keys.session, {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      flatNo: user.flatNo
    });

    showMessage(messageEl, "Login successful.", false);
    redirectByRole(user.role);
  });
}

function setupSignup() {
  const form = document.getElementById("signupForm");
  const messageEl = document.getElementById("signupMessage");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim().toLowerCase();
    const flatNo = document.getElementById("signupFlat").value.trim();
    const password = document.getElementById("signupPassword").value.trim();
    const confirmPassword = document.getElementById("signupConfirmPassword").value.trim();

    if (!name || !email || !flatNo || !password) {
      showMessage(messageEl, "Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      showMessage(messageEl, "Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      showMessage(messageEl, "Passwords do not match.");
      return;
    }

    const users = getData(keys.users, []);
    if (users.some((u) => u.email.toLowerCase() === email)) {
      showMessage(messageEl, "Email already exists. Please login.");
      return;
    }

    const newUser = {
      id: `u-family-${Date.now()}`,
      name,
      email,
      password,
      role: "family",
      flatNo
    };

    users.push(newUser);
    setData(keys.users, users);
    setData(keys.session, {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      flatNo: newUser.flatNo
    });

    showMessage(messageEl, "Signup successful. Redirecting...", false);
    redirectByRole(newUser.role);
  });
}

async function bootAuth() {
  await initializeData();
  const activeSession = getData(keys.session, null);
  if (activeSession && (window.location.pathname.endsWith("login.html") || window.location.pathname.endsWith("signup.html"))) {
    redirectByRole(activeSession.role);
    return;
  }
  setupLogin();
  setupSignup();
}

bootAuth().catch((err) => {
  // Helps beginners identify JSON/server setup issues quickly.
  console.error("Initialization failed:", err);
});
