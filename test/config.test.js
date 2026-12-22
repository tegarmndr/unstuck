import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const { APP_URL, DEFAULT_ROUND_MIN, EXTRA_MIN, PROBLEM_NAME_MAX, ROUND_LIMITS, STORAGE_KEYS } = await import(
  "../js/config.js"
);
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the default rounds are three, shorter each time, within the limits", () => {
  assert.equal(DEFAULT_ROUND_MIN.length, 3);
  assert.ok(DEFAULT_ROUND_MIN.every((m, i) => i === 0 || m < DEFAULT_ROUND_MIN[i - 1]));
  assert.ok(DEFAULT_ROUND_MIN.every((m) => m >= ROUND_LIMITS.min && m <= ROUND_LIMITS.max));
  assert.ok(EXTRA_MIN > 0 && EXTRA_MIN < DEFAULT_ROUND_MIN.at(-1) + 1);
});

test("the name fields in index.html take the longest name allowed", () => {
  assert.match(read("index.html"), new RegExp(`id="setInput" maxlength="${PROBLEM_NAME_MAX}"`));
});

test("the app's address is the published one", () => {
  assert.equal(APP_URL, "https://tegarmndr.github.io/unstuck/");
  assert.match(read("index.html"), new RegExp(APP_URL.replaceAll(".", "\\.")));
});

test("everything stored is under its own unstuck- name, and CONTRIBUTING says what each one keeps", () => {
  const names = Object.values(STORAGE_KEYS);
  assert.equal(new Set(names).size, names.length);
  const doc = read("CONTRIBUTING.md");
  for (const name of names) {
    assert.match(name, /^unstuck-[a-z-]+$/);
    assert.match(doc, new RegExp(`^\\| \`${name}\` \\|`, "m"), name);
  }
});

test("the script that sets the theme before the page paints reads the same names", () => {
  const early = read("index.html").match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.match(early, new RegExp(`"${STORAGE_KEYS.theme}"`));
  assert.match(early, new RegExp(`"${STORAGE_KEYS.palette}"`));
});
