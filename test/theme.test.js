import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { freshPage, localStorage } from "./helpers/browser.js";

// index.html puts stored choices on <html> before the page paints; the module starts from them
const root = document.documentElement;
root.dataset.theme = "dark";
root.dataset.palette = "teal";
const appearance = await import("../js/theme.js");
const { PALETTES, onAppearanceChange, setPalette, setTheme } = appearance;

const seen = [];
onAppearanceChange((change) => seen.push(change));

const pressed = (attr) =>
  Object.fromEntries(
    [...document.querySelectorAll(`[${attr}]`)].map((b) => [b.getAttribute(attr), b.getAttribute("aria-pressed")]),
  );

beforeEach(() => {
  freshPage();
  localStorage.clear();
  seen.length = 0;
});

test("starts from the choices already on the page", () => {
  assert.equal(appearance.theme, "dark");
  assert.equal(appearance.palette, "teal");
});

test("picking Light or Dark stores it, puts it on the page and presses its buttons", () => {
  setTheme("light");
  assert.equal(appearance.theme, "light");
  assert.equal(root.dataset.theme, "light");
  assert.equal(localStorage.getItem("unstuck-theme"), "light");
  assert.deepEqual(pressed("data-theme-choice"), { system: "false", light: "true", dark: "false" });
  // Both sets of buttons, the page's and the one in Settings
  const light = [...document.querySelectorAll('[data-theme-choice="light"]')];
  assert.equal(light.length, 2);
  assert.ok(light.every((b) => b.getAttribute("aria-pressed") === "true"));
  assert.deepEqual(seen, [{ theme: "light", palette: "teal" }]);
});

test("picking System forgets the stored theme", () => {
  setTheme("dark");
  setTheme("system");
  assert.equal(localStorage.getItem("unstuck-theme"), null);
  assert.equal(root.dataset.theme, "system");
  assert.deepEqual(pressed("data-theme-choice"), { system: "true", light: "false", dark: "false" });
});

test("picking a colour stores it, puts it on the page and presses its button", () => {
  setPalette("rose");
  assert.equal(appearance.palette, "rose");
  assert.equal(root.dataset.palette, "rose");
  assert.equal(localStorage.getItem("unstuck-palette"), "rose");
  assert.equal(pressed("data-palette-choice").rose, "true");
  assert.equal(Object.values(pressed("data-palette-choice")).filter((p) => p === "true").length, 1);
  assert.deepEqual(seen.at(-1), { theme: appearance.theme, palette: "rose" });
});

test("Violet is the default, so picking it takes the colour off the page and out of storage", () => {
  setPalette("sky");
  setPalette("violet");
  assert.equal(root.dataset.palette, undefined);
  assert.equal(localStorage.getItem("unstuck-palette"), null);
  assert.equal(pressed("data-palette-choice").violet, "true");
});

test("a colour we don't have is Violet", () => {
  setPalette("sky");
  setPalette("mint");
  assert.equal(appearance.palette, "violet");
  assert.equal(root.dataset.palette, undefined);
});

test("every colour has a button", () => {
  assert.deepEqual(Object.keys(pressed("data-palette-choice")).sort(), [...PALETTES].sort());
});

test("a choice that can't be stored still applies", (t) => {
  t.mock.method(Storage.prototype, "setItem", () => {
    throw new Error("full");
  });
  t.mock.method(Storage.prototype, "removeItem", () => {
    throw new Error("blocked");
  });
  setTheme("dark");
  setPalette("peach");
  setPalette("violet");
  setTheme("system");
  assert.equal(root.dataset.theme, "system");
  assert.equal(root.dataset.palette, undefined);
  assert.equal(seen.length, 4);
});

// The script at the top of index.html that puts stored choices on <html> before the page paints
const early = readFileSync(new URL("../index.html", import.meta.url), "utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const runEarly = new Function(early);

test("before the page paints, stored choices go on the page", () => {
  delete root.dataset.theme;
  delete root.dataset.palette;
  localStorage.setItem("unstuck-theme", "light");
  localStorage.setItem("unstuck-palette", "peach");
  runEarly();
  assert.equal(root.dataset.theme, "light");
  assert.equal(root.dataset.palette, "peach");
});

test("before the page paints, every colour but the default is known, and anything else is left off", () => {
  for (const p of PALETTES.filter((p) => p !== "violet")) {
    delete root.dataset.palette;
    localStorage.setItem("unstuck-palette", p);
    runEarly();
    assert.equal(root.dataset.palette, p);
  }
  delete root.dataset.theme;
  delete root.dataset.palette;
  localStorage.setItem("unstuck-theme", "sepia");
  localStorage.setItem("unstuck-palette", "mint");
  runEarly();
  assert.equal(root.dataset.theme, undefined);
  assert.equal(root.dataset.palette, undefined);
});
