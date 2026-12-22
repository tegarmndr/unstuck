import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "./helpers/browser.js";

const { icon } = await import("../js/icons.js");

test("an icon is a 16px outline in the button's text colour, hidden from screen readers", () => {
  const svg = new DOMParser().parseFromString(icon("play"), "image/svg+xml").documentElement;
  assert.equal(svg.getAttribute("width"), "16");
  assert.equal(svg.getAttribute("stroke"), "currentColor");
  assert.equal(svg.getAttribute("fill"), "none");
  assert.equal(svg.getAttribute("aria-hidden"), "true");
  assert.ok(svg.querySelector("path"));
});

test("every icon the page asks for exists", () => {
  const render = readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  // icon("pencil"), and the icon names given to the buttons: b("rest", t("btn.rest"), "ghost", "coffee")
  const asked = new Set([
    ...[...render.matchAll(/icon\("(\w+)"\)/g)].map((m) => m[1]),
    ...[...render.matchAll(/"(?:primary|ghost|quiet|ok|warn)",\s*(?:compact \? "" : )?"(\w+)"/g)].map((m) => m[1]),
  ]);
  assert.ok(asked.size >= 8, [...asked].join(", "));
  for (const name of asked) assert.doesNotMatch(icon(name), /undefined/, name);
});
