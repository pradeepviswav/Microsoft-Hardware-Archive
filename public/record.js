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
  const large = photo.closest("a");
  const thumbs = [...record.querySelectorAll(".record-thumbs a")];
  const credits = record.querySelectorAll("[data-gallery-credit]");
  const fallback = document.createElement("div");
  fallback.textContent = "Image unavailable";
  fallback.hidden = true;
  large.append(fallback);
  let current = 0;
  const unavailable = () => {
    photo.hidden = true;
    fallback.hidden = false;
    large.setAttribute("aria-label", "Image unavailable");
  };
  photo.addEventListener("error", unavailable);
  if (photo.complete && !photo.naturalWidth) unavailable();

  function showImage(index) {
    current = (index + thumbs.length) % thumbs.length;
    const item = thumbs[current];
    const description = item.querySelector("img").alt;
    const url = item.getAttribute("href");
    large.href = url;
    large.setAttribute("aria-label", "Open full image of " + description);
    photo.alt = description;
    photo.hidden = false;
    fallback.hidden = true;
    photo.src = url;
    thumbs.forEach((thumb, i) => {
      credits[i].hidden = i !== current;
      if (i === current) thumb.setAttribute("aria-current", "true");
      else thumb.removeAttribute("aria-current");
    });
  }
  thumbs.forEach((thumb, index) => {
    credits[index].hidden = index !== current;
    thumb.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showImage(index);
    });
    thumb.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      showImage(index + (event.key === "ArrowRight" ? 1 : -1));
      thumbs[current].focus({ preventScroll: true });
    });
  });

  // Leave vertical scrolling and pinch zoom to the browser.
  if (thumbs.length) {
    let start;
    let swiped = false;
    large.addEventListener("pointerdown", (event) => {
      start = event.pointerType === "touch" && event.isPrimary ? event : null;
      swiped = false;
    });
    large.addEventListener("pointercancel", () => { start = null; });
    large.addEventListener("pointerup", (event) => {
      if (start?.pointerId !== event.pointerId) return;
      const dx = event.clientX - start.clientX;
      const dy = event.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
      swiped = true;
      showImage(current + (dx < 0 ? 1 : -1));
    });
    large.addEventListener("click", (event) => {
      if (swiped && event.detail) event.preventDefault();
    });
  }
}
