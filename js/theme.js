const THEME_KEY = "ams_theme";

export function initTheme(toggleId = "themeToggle") {
  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);

  const toggle = document.getElementById(toggleId);
  if (!toggle) return;

  toggle.checked = savedTheme === "dark";
  toggle.addEventListener("change", () => {
    const nextTheme = toggle.checked ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem(THEME_KEY, nextTheme);
  });
}
