// The same navigation stays functional on pre-rendered pages without loading React.
const theme = document.querySelector("[data-theme-toggle]");
function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  theme.textContent = dark ? "◑" : "◐";
  theme.setAttribute(
    "aria-label",
    dark ? "Switch to light mode" : "Switch to dark mode",
  );
}
theme.hidden = false;
theme.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme !== "dark");
  try {
    localStorage.setItem(
      "archive-theme",
      JSON.stringify(document.documentElement.dataset.theme),
    );
  } catch {}
});

const count = document.querySelector("[data-saved-count]");
function refreshHeader() {
  try {
    applyTheme(JSON.parse(localStorage.getItem("archive-theme")) === "dark");
    const ids = JSON.parse(localStorage.getItem("archive-saved") || "[]");
    if (Array.isArray(ids)) {
      count.textContent = new Set(ids.filter(Number.isInteger)).size;
      count.hidden = false;
    }
  } catch {
    // Storage may be blocked. Links and the theme switch still work.
  }
}
refreshHeader();
window.addEventListener("pageshow", refreshHeader);
window.addEventListener("storage", refreshHeader);
window.addEventListener("archive-saved-change", refreshHeader);
