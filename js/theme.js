// Appearance: the theme (system, the default with nothing stored | light | dark) and the colour
// palette (violet, the default with nothing stored | rose | peach | teal | sky).
// index.html applies stored choices before the page paints; this keeps them in sync afterwards.

import { STORAGE_KEYS } from "./config.js";

export const PALETTES = ["violet", "rose", "peach", "teal", "sky"];

const root = document.documentElement;
export let theme = root.dataset.theme || "system";
export let palette = root.dataset.palette || "violet";

const listeners = [];
/** Called with { theme, palette } after either changes (the mini timer mirrors them). */
export const onAppearanceChange = (fn) => listeners.push(fn);

function store(key, value, isDefault) {
  try {
    if (isDefault) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}

function pressed(attr, value) {
  document
    .querySelectorAll(`[${attr}]`)
    .forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute(attr) === value)));
}

export function setTheme(t) {
  theme = t;
  store(STORAGE_KEYS.theme, t, t === "system");
  root.dataset.theme = t;
  pressed("data-theme-choice", t);
  listeners.forEach((fn) => fn({ theme, palette }));
}

export function setPalette(p) {
  palette = PALETTES.includes(p) ? p : "violet";
  store(STORAGE_KEYS.palette, palette, palette === "violet");
  if (palette === "violet") delete root.dataset.palette;
  else root.dataset.palette = palette;
  pressed("data-palette-choice", palette);
  listeners.forEach((fn) => fn({ theme, palette }));
}
