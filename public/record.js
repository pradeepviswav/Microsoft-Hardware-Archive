// Progressive enhancements; all facts, citations, and family links remain usable without JS.
for (const button of document.querySelectorAll("[data-copy]")) {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const content = document.getElementById(button.dataset.copy);
    const status = document.getElementById("citation-status");
    try {
      await navigator.clipboard.writeText(content.textContent);
      status.textContent = "Citation copied.";
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(content);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent =
        "Copy is unavailable here. Citation selected; press Ctrl+C or Command+C to copy.";
    }
  });
}
document.addEventListener("keydown", (event) => {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;
  const target = event.target;
  if (
    target.isContentEditable ||
    target.closest(
      'input, textarea, select, button, a, summary, [role="tab"], [role="slider"]',
    )
  )
    return;
  const relation =
    event.key === "ArrowLeft"
      ? "prev"
      : event.key === "ArrowRight"
        ? "next"
        : null;
  if (!relation) return;
  const link = document.querySelector(
    `.family-navigation a[rel="${relation}"]`,
  );
  if (link) {
    event.preventDefault();
    window.location.assign(link.href);
  }
});

const record = document.querySelector("[data-device-id]");
const id = Number(record.dataset.deviceId);
const message = record.querySelector("[data-selection-message]");
const theme = document.querySelector("[data-theme-toggle]");
function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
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

const selections = record.querySelectorAll("[data-selection]");
function readSelection(key) {
  try {
    const storage = key === "archive-saved" ? localStorage : sessionStorage;
    const values = JSON.parse(storage.getItem(key) || "[]");
    return Array.isArray(values)
      ? [...new Set(values.filter(Number.isInteger))]
      : [];
  } catch {
    return [];
  }
}
function refresh() {
  try {
    applyTheme(JSON.parse(localStorage.getItem("archive-theme")) === "dark");
  } catch {}
  for (const button of selections) {
    const key = button.dataset.selection;
    const selected = readSelection(key).includes(id);
    button.hidden = false;
    button.setAttribute("aria-pressed", String(selected));
    button.textContent =
      key === "archive-saved"
        ? selected
          ? "♥ Saved"
          : "♡ Save"
        : selected
          ? "✓ Comparing"
          : "+ Compare";
  }
}
for (const button of selections) {
  button.addEventListener("click", () => {
    const key = button.dataset.selection;
    const saved = key === "archive-saved";
    const current = readSelection(key);
    const remove = current.includes(id);
    if (!saved && !remove && current.length >= 3) {
      message.textContent =
        "Comparison is full. Remove a device in the collection first.";
      return;
    }
    const next = remove
      ? current.filter((value) => value !== id)
      : [...current, id];
    try {
      const storage = saved ? localStorage : sessionStorage;
      storage.setItem(key, JSON.stringify(next));
      refresh();
      message.textContent = saved
        ? remove
          ? "Removed from Saved."
          : "Added to Saved."
        : remove
          ? "Removed from comparison."
          : "Added to comparison. ";
      if (!saved && !remove) {
        const link = document.createElement("a");
        link.href = "/#collection";
        link.textContent = "Continue in the collection →";
        message.append(link);
      }
    } catch {
      message.textContent =
        "Browser storage is unavailable. Changes could not be saved.";
    }
  });
}
refresh();
window.addEventListener("pageshow", refresh);
window.addEventListener("storage", refresh);

// No requests to YouTube until the visitor explicitly starts playback.
const play = record.querySelector("[data-video]");
if (play) {
  play.hidden = false;
  play.addEventListener("click", () => {
    const player = document.createElement("iframe");
    player.title = play.getAttribute("aria-label");
    player.src =
      "https://www.youtube-nocookie.com/embed/" +
      play.dataset.video +
      "?autoplay=1";
    player.allow = "autoplay; encrypted-media; picture-in-picture";
    player.allowFullscreen = true;
    player.referrerPolicy = "strict-origin-when-cross-origin";
    play.replaceWith(player);
    player.focus();
  });
}
const photo = record.querySelector(".record-enlarge img");
if (photo) {
  const unavailable = () => {
    const fallback = document.createElement("div");
    fallback.className = "record-placeholder";
    fallback.textContent = "Image unavailable";
    photo.closest("a")?.replaceWith(fallback);
  };
  photo.addEventListener("error", unavailable);
  if (photo.complete && !photo.naturalWidth) unavailable();
}
