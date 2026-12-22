#!/usr/bin/env node
// Checks the coverage that c8 measured while the tests ran (coverage/coverage-summary.json): every
// file in js/ needs TARGET % of its lines, branches and functions run by the tests.
//
// Usage: npm run coverage   (runs the tests under c8, then this)

import { readFileSync } from "node:fs";
import { basename } from "node:path";

const TARGET = 90;
const METRICS = ["lines", "branches", "functions"];

const summary = JSON.parse(readFileSync(new URL("../coverage/coverage-summary.json", import.meta.url), "utf8"));
const files = Object.fromEntries(
  Object.entries(summary)
    .filter(([path]) => path !== "total")
    .map(([path, c]) => [basename(path), Object.fromEntries(METRICS.map((m) => [m, c[m].pct]))]),
);

const problems = [];

for (const [name, has] of Object.entries(files)) {
  const short = METRICS.filter((m) => has[m] < TARGET);
  if (short.length) problems.push(`js/${name}: ${short.map((m) => `${m} ${has[m]}%`).join(", ")}, below ${TARGET}%`);
}

if (problems.length) {
  console.error(`Coverage:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(`Coverage: all ${Object.keys(files).length} files at ${TARGET}% or more`);
