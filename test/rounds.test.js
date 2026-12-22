import assert from "node:assert/strict";
import { test } from "node:test";
import { MIN } from "./helpers/browser.js";

const { plannedTime } = await import("../js/rounds.js");

test("the plan is what the three rounds add up to", () => {
  assert.equal(plannedTime(), 30 * MIN);
});
