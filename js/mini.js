// The mini timer: a Document Picture-in-Picture window that stays on top of other apps (Chrome/Edge).

import { STORAGE_KEYS } from "./config.js";
import { S } from "./state.js";
import { onAppearanceChange, palette, theme } from "./theme.js";

export const MINI_SUPPORTED = "documentPictureInPicture" in window;

/** The open PiP window, or null. */
export let mini = null;

/**
 * Whether the user has the mini timer on. Only the Mini timer button changes it: closing the PiP
 * window or ending a session leaves it on, so the window comes back. Kept across visits.
 */
export let miniOn = storedMiniOn();
let opening = false; // a requestWindow() call is in flight
let handlers = { onClick: () => {}, onChange: () => {} };

/** onClick handles button clicks inside the window; onChange re-renders after it opens or closes. */
export function configureMini(h) {
  handlers = h;
}

/** On, unless it was turned off on an earlier visit. */
export function storedMiniOn() {
  try {
    return localStorage.getItem(STORAGE_KEYS.mini) !== "off";
  } catch {
    return true;
  }
}

function saveMiniOn() {
  try {
    if (miniOn) localStorage.removeItem(STORAGE_KEYS.mini);
    else localStorage.setItem(STORAGE_KEYS.mini, "off");
  } catch {
    // private mode or storage full: it still works until the page is closed
  }
}

/** Opens the window if the mini timer is on. Has to be called inside a click or key press. */
export async function openMini() {
  if (!MINI_SUPPORTED || !miniOn || mini || opening) return;
  opening = true;
  try {
    mini = await documentPictureInPicture.requestWindow({
      width: 300,
      height: 270,
      preferInitialWindowPlacement: true, // always the default spot and size, not where it was last dragged
    });
  } catch {
    mini = null;
    return;
  } finally {
    opening = false;
  }

  const d = mini.document;
  applyAppearance(theme, palette);
  d.head.innerHTML = `<meta charset="UTF-8"><title>Unstuck</title>
    <link rel="stylesheet" href="${new URL("css/mini.css", document.baseURI)}">`;
  d.body.innerHTML = `
    <div class="head">
      <div class="brand"><img id="mIcon" alt="">Unstuck</div>
      <span class="sess mono" id="mSession"></span>
    </div>
    <div class="mid">
      <div class="set" id="mSet"></div>
      <div class="status" id="mStatus"></div>
      <div class="cd mono" id="mCd"></div>
      <div class="bar"><div id="mBar"></div></div>
    </div>
    <div class="acts" id="mActs"></div>`;
  const icon = document.querySelector('link[rel="icon"]');
  if (icon) d.getElementById("mIcon").src = icon.href;

  d.addEventListener("click", handlers.onClick);
  mini.addEventListener("pagehide", () => {
    mini = null;
    handlers.onChange();
  });
  handlers.onChange();
}

/** Closes the window but leaves the mini timer on, as when the session ends. */
export function closeMini() {
  if (mini) mini.close();
  mini = null;
}

/** The Mini timer button: the only thing that turns it on or off. */
export function toggleMini() {
  miniOn = !miniOn;
  saveMiniOn();
  if (miniOn) openMini();
  else closeMini();
}

// The window doesn't always see the system's light or dark setting as the page does: with Chrome set
// to Light on a computer set to Dark, the page is light but the window is dark. So for System, the
// page tells the window which one it is showing.
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const shownTheme = (t) => (t === "system" ? (systemDark.matches ? "dark" : "light") : t);

function applyAppearance(t, p) {
  if (!mini) return;
  const html = mini.document.documentElement;
  html.dataset.theme = shownTheme(t);
  if (p === "violet") delete html.dataset.palette;
  else html.dataset.palette = p;
}

onAppearanceChange(({ theme: t, palette: p }) => applyAppearance(t, p));
systemDark.addEventListener("change", () => applyAppearance(theme, palette));

// Browsers only allow opening PiP right after a click or key press on the page itself (clicking the
// browser's tab doesn't count). So if the window was closed but the mini timer is still on, the first
// interaction on the page during a session brings it back.
function reopenOnInteraction(e) {
  if (!MINI_SUPPORTED || !miniOn || mini || S.state === "idle" || S.state === "done") return;
  // These buttons manage the mini timer themselves; reopening here would fight them.
  if (e.target.closest?.('[data-action="toggleMini"],[data-action="endSession"]')) return;
  openMini();
}
// On click and keyup, not pointerdown and keydown: the window takes the focus as it opens, so opening
// it on the press would swallow the click it belongs to (Start timer would do nothing). The press
// still counts as the user's action when the click or keyup arrives.
document.addEventListener("click", reopenOnInteraction, true);
document.addEventListener("keyup", reopenOnInteraction, true);
