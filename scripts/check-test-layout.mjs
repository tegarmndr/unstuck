#!/usr/bin/env node
// Keeps test/ a mirror of js/: every js/<name>.js has its tests in test/<name>.test.js, and every
// test file is named after the file it tests. Helpers for the tests live in test/helpers/.
//
// Usage: node scripts/check-test-layout.mjs   (run by npm test)

import { readdirSync } from "node:fs";

const list = (dir, ending) =>
  readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(ending))
    .map((e) => e.name.slice(0, -ending.length));

const sources = list("js", ".js");
const tests = list("test", ".test.js");
const problems = [];

for (const name of sources) {
  if (!tests.includes(name)) problems.push(`js/${name}.js has no tests: add test/${name}.test.js`);
}
for (const name of tests) {
  if (!sources.includes(name)) problems.push(`test/${name}.test.js tests no file: name it after the js/ file it tests`);
}

if (problems.length) {
  console.error(`test/ doesn't mirror js/:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(`test/ mirrors js/: all ${sources.length} files have tests`);
