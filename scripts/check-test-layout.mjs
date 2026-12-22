#!/usr/bin/env node
// Keeps test/ a mirror of js/: every js/<name>.js has its tests in test/<name>.test.js, and every
// test file is named after the file it tests. Helpers for the tests live in test/helpers/.
//
// Usage: node scripts/check-test-layout.mjs   (run by npm test)

import { readdirSync } from "node:fs";

// Files that don't have tests yet. Take a file off the list in the PR that adds its tests; the
// check fails if a file on the list has tests, so the list only gets shorter.
const NOT_TESTED_YET = [
  "alarm.js",
  "cards.js",
  "config.js",
  "help.js",
  "howto.js",
  "icons.js",
  "main.js",
  "mini.js",
  "render.js",
  "theme.js",
];

const list = (dir, ending) =>
  readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(ending))
    .map((e) => e.name.slice(0, -ending.length));

const sources = list("js", ".js");
const tests = list("test", ".test.js");
const untested = new Set(NOT_TESTED_YET.map((f) => f.replace(/\.js$/, "")));
const problems = [];

for (const name of sources) {
  if (untested.has(name)) {
    if (tests.includes(name))
      problems.push(`test/${name}.test.js exists: take ${name}.js off NOT_TESTED_YET in this script`);
  } else if (!tests.includes(name)) problems.push(`js/${name}.js has no tests: add test/${name}.test.js`);
}
for (const name of tests) {
  if (!sources.includes(name)) problems.push(`test/${name}.test.js tests no file: name it after the js/ file it tests`);
}
for (const name of untested) {
  if (!sources.includes(name)) problems.push(`${name}.js is on NOT_TESTED_YET but isn't in js/: take it off the list`);
}

if (problems.length) {
  console.error(`test/ doesn't mirror js/:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(`test/ mirrors js/: ${sources.length - untested.size} of ${sources.length} files have tests`);
