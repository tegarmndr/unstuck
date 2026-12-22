#!/usr/bin/env node
// Checks the coverage that c8 measured while the tests ran (coverage/coverage-summary.json): every
// file in js/ needs all of its lines, branches and functions run by the tests.
//
// The files below don't have all of them yet. Each keeps the coverage it has now as its floor: it
// may not go below it, and when tests take it higher the floor is raised to match, in the same PR.
// A file that reaches 100% leaves the list. A new file starts at 100%.
//
// Usage: npm run coverage   (runs the tests under c8, then this)

import { readFileSync } from "node:fs";
import { basename } from "node:path";

const FULL = 100;
const METRICS = ["lines", "branches", "functions"];

const FLOORS = {
  "alarm.js": { branches: 96.77 },
  "cards.js": { lines: 99.4, branches: 95.72 },
  "format.js": { branches: 90.9 },
  "mini.js": { lines: 98.46, branches: 98.11, functions: 90.9 },
  "render.js": { lines: 99.76, branches: 98.95 },
  "rounds.js": { branches: 97.56 },
  "session.js": { branches: 98.83 },
  "showcase.js": { branches: 94.28 },
  "timer.js": { branches: 98.07 },
};

const summary = JSON.parse(readFileSync(new URL("../coverage/coverage-summary.json", import.meta.url), "utf8"));
const files = Object.fromEntries(
  Object.entries(summary)
    .filter(([path]) => path !== "total")
    .map(([path, c]) => [basename(path), Object.fromEntries(METRICS.map((m) => [m, c[m].pct]))]),
);

const dropped = [];
const raise = [];

for (const [name, has] of Object.entries(files)) {
  for (const m of METRICS) {
    const floor = FLOORS[name]?.[m] ?? FULL;
    if (has[m] < floor) dropped.push(`js/${name}: ${m} ${has[m]}%, below ${floor}%`);
    else if (has[m] > floor) raise.push(`js/${name}: ${m} is now ${has[m]}%, raise its floor from ${floor}%`);
  }
}
for (const name of Object.keys(FLOORS)) {
  if (!(name in files)) raise.push(`js/${name} is gone: take it out of FLOORS`);
}

if (dropped.length || raise.length) {
  if (dropped.length) console.error(`Coverage dropped:\n${dropped.map((p) => `  - ${p}`).join("\n")}`);
  if (raise.length) {
    console.error(
      `Coverage went up, so update FLOORS in scripts/check-coverage.mjs (a file at 100% leaves it):\n${raise.map((p) => `  - ${p}`).join("\n")}`,
    );
  }
  process.exit(1);
}
const below = Object.keys(FLOORS).length;
console.log(
  `Coverage: ${Object.keys(files).length - below} files at 100%, ${below} at their floor in scripts/check-coverage.mjs`,
);
