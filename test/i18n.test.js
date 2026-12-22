import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import "./helpers/browser.js";

const { LANGUAGES, STRINGS } = await import("../js/i18n.js");
const { en } = STRINGS;
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g))].sort();

for (const lang of LANGUAGES.filter((l) => l !== "en")) {
  test(`${lang} has the same texts as English`, () => {
    assert.deepEqual(Object.keys(STRINGS[lang]).sort(), Object.keys(en).sort());
  });

  test(`${lang} uses the same placeholders as English`, () => {
    for (const [key, text] of Object.entries(en)) {
      const other = STRINGS[lang][key];
      // A text can be a function in one language only, where a plural needs it
      if (typeof text === "string" && typeof other === "string") {
        assert.deepEqual(placeholders(other), placeholders(text), key);
      }
    }
  });
}

test("every text index.html asks for exists", () => {
  const html = read("index.html");
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]);
  for (const [, pairs] of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    keys.push(...pairs.split(";").map((pair) => pair.split(":")[1]));
  }
  assert.ok(keys.length > 0);
  assert.deepEqual(
    keys.filter((k) => !(k in en)),
    [],
  );
});

test("every text the code names exists", () => {
  // Any quoted "group.name" whose group is one of the dictionary's. Keys put together from parts aren't seen.
  const groups = [
    ...new Set(
      Object.keys(en)
        .filter((k) => k.includes("."))
        .map((k) => k.split(".")[0]),
    ),
  ];
  const key = new RegExp(`"((?:${groups.join("|")})\\.\\w+)"`, "g");
  const files = readdirSync(new URL("../js", import.meta.url)).filter((f) => f !== "i18n.js");
  const named = files.flatMap((f) => [...read(`js/${f}`).matchAll(key)].map((m) => [f, m[1]]));
  assert.ok(named.length > 0);
  assert.deepEqual(
    named.filter(([, k]) => !(k in en)),
    [],
  );
});
