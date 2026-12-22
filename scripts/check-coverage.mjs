#!/usr/bin/env node
// Checks the coverage that c8 measured while the tests ran (coverage/coverage-summary.json): every
// file in js/ needs TARGET % of its lines, branches and functions run by the tests.
//
// Usage: npm run coverage   (runs the tests under c8, then this)

import { readFileSync } from "node:fs";
import { basename } from "node:path";

const TARGET = 90;
const METRICS = ["lines", "branches", "functions"];

// Files that aren't at TARGET yet, with the coverage they have now. A file on the list may not go
// below these numbers. Raise them when tests are added, and take the file off the list once it
// reaches TARGET: the check fails until you do, so the list only gets shorter.
// A function the tests never call counts none of its branches, so a file with few tests can show a
// high branch number that drops as its functions get tests: lower it in that PR and say why.
const BELOW_TARGET = {
  "alarm.js": { lines: 52, branches: 42, functions: 83 },
  "cards.js": { lines: 17, branches: 100, functions: 3 },
  "format.js": { lines: 100, branches: 90, functions: 85 },
  "help.js": { lines: 30, branches: 66, functions: 10 },
  "howto.js": { lines: 0, branches: 0, functions: 0 },
  "i18n.js": { lines: 93, branches: 60, functions: 22 },
  "icons.js": { lines: 0, branches: 0, functions: 0 },
  "invite.js": { lines: 46, branches: 100, functions: 36 },
  "main.js": { lines: 0, branches: 0, functions: 0 },
  "mini.js": { lines: 46, branches: 40, functions: 27 },
  "render.js": { lines: 0, branches: 0, functions: 0 },
  "rounds.js": { lines: 42, branches: 50, functions: 20 },
  "share.js": { lines: 71, branches: 100, functions: 36 },
  "showcase.js": { lines: 43, branches: 100, functions: 27 },
  "theme.js": { lines: 46, branches: 100, functions: 20 },
  "timer.js": { lines: 91, branches: 95, functions: 75 },
};

const summary = JSON.parse(readFileSync(new URL("../coverage/coverage-summary.json", import.meta.url), "utf8"));
const files = Object.fromEntries(
  Object.entries(summary)
    .filter(([path]) => path !== "total")
    .map(([path, c]) => [basename(path), Object.fromEntries(METRICS.map((m) => [m, c[m].pct]))]),
);

const problems = [];
const notes = [];
const show = (c) => METRICS.map((m) => `${m} ${c[m]}%`).join(", ");

for (const [name, has] of Object.entries(files)) {
  const floor = BELOW_TARGET[name];
  if (!floor) {
    const short = METRICS.filter((m) => has[m] < TARGET);
    if (short.length) problems.push(`js/${name}: ${short.map((m) => `${m} ${has[m]}%`).join(", ")}, below ${TARGET}%`);
  } else if (METRICS.every((m) => has[m] >= TARGET)) {
    problems.push(`js/${name} is at ${TARGET}% now (${show(has)}): take it off BELOW_TARGET in this script`);
  } else {
    const dropped = METRICS.filter((m) => has[m] < floor[m]);
    if (dropped.length) {
      problems.push(`js/${name}: ${dropped.map((m) => `${m} ${has[m]}%, was ${floor[m]}%`).join("; ")}`);
    } else if (METRICS.some((m) => Math.floor(has[m]) > floor[m])) {
      notes.push(`js/${name} went up (${show(has)}): raise its numbers in BELOW_TARGET`);
    }
  }
}
for (const name of Object.keys(BELOW_TARGET)) {
  if (!files[name]) problems.push(`${name} is on BELOW_TARGET but isn't in js/: take it off the list`);
}

for (const note of notes) console.log(`note: ${note}`);
if (problems.length) {
  console.error(`Coverage:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
const done = Object.keys(files).length - Object.keys(BELOW_TARGET).length;
console.log(
  `Coverage: ${done} of ${Object.keys(files).length} files at ${TARGET}% or more; the others haven't dropped`,
);
