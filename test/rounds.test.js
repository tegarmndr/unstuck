import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { freshPage, localStorage, MIN, storage } from "./helpers/browser.js";

// Round lengths set on an earlier visit, there before the page loads
localStorage.setItem("unstuck-rounds", JSON.stringify([20, 10, 10]));
const rounds = await import("../js/rounds.js");
const { S } = await import("../js/state.js");
const { DEFAULT_ROUND_MIN } = await import("../js/config.js");

const field = (n) => document.getElementById(`r${n}`);
const stored = () => JSON.parse(localStorage.getItem("unstuck-rounds"));
const note = () => document.getElementById("settingsNote").textContent;

/** Types into a round's field, as the page passes it on. */
function type(n, value) {
  field(n).value = value;
  return rounds.onRoundInput({ target: field(n) });
}

/** Leaves a round's field. */
const leave = (n) => rounds.onRoundCommit({ target: field(n) });

beforeEach(() => {
  freshPage();
  rounds.renderFields();
});

// These two run first, before any test changes the lengths
test("round lengths set on an earlier visit are used, and the plan is what they add up to", () => {
  assert.deepEqual(rounds.roundMin, [20, 10, 10]);
  assert.equal(rounds.plannedTime(), 40 * MIN);
  assert.equal(rounds.isDefaultRounds(), false);
});

test("each round has a field with its minutes, and the default as the placeholder", () => {
  const fields = [1, 2, 3].map(field);
  assert.deepEqual(
    fields.map((f) => [f.value, f.placeholder, f.min, f.max]),
    [
      ["20", "15", "1", "180"],
      ["10", "10", "1", "180"],
      ["10", "5", "1", "180"],
    ],
  );
  assert.equal(document.querySelector('label[for="r1"]').textContent.trim(), "Round 1");
});

test("a whole number in range is saved as it's typed", () => {
  assert.equal(type(1, "25"), true);
  assert.deepEqual(
    [rounds.roundMin, stored()],
    [
      [25, 10, 10],
      [25, 10, 10],
    ],
  );
  assert.equal(field(1).getAttribute("aria-invalid"), "false");
});

test("anything else is only marked, and leaving the field puts the saved value back", () => {
  for (const bad of ["", "0", "181", "2.5"]) {
    type(2, bad);
    assert.equal(field(2).getAttribute("aria-invalid"), "true", bad);
    assert.equal(rounds.roundMin[1], 10);
  }
  assert.equal(leave(2), true);
  assert.deepEqual([field(2).value, field(2).getAttribute("aria-invalid")], ["10", "false"]);
});

test("input from anything but a round's field is left to others", () => {
  const other = document.getElementById("setInput");
  assert.equal(rounds.onRoundInput({ target: other }), false);
  assert.equal(rounds.onRoundCommit({ target: other }), false);
});

test("a change still applies when the browser won't store it", () => {
  storage.refuses.add("setItem");
  type(3, "7");
  assert.equal(rounds.roundMin[2], 7);
});

test("the panel says the default while it's in use, and what it was once it's changed", () => {
  rounds.renderRoundsPanel(true);
  assert.equal(document.getElementById("settings").hidden, false);
  assert.equal(document.getElementById("settingsBtn").getAttribute("aria-expanded"), "true");
  assert.deepEqual([note(), document.getElementById("resetRounds").disabled], ["Default was 15 / 10 / 5 min.", false]);

  rounds.resetRounds();
  rounds.renderRoundsPanel(true);
  assert.deepEqual([note(), document.getElementById("resetRounds").disabled], ["Default: 15 / 10 / 5 min.", true]);

  rounds.renderRoundsPanel(false);
  assert.equal(document.getElementById("settings").hidden, true);
});

test("Reset puts the defaults back in the fields and forgets the stored lengths", () => {
  type(1, "40");
  rounds.resetRounds();
  assert.deepEqual(rounds.roundMin, [15, 10, 5]);
  assert.equal(localStorage.getItem("unstuck-rounds"), null);
  assert.equal(field(1).value, "15");
});

test("the panel says a bad value can't be used, and that a change waits while a round runs", () => {
  type(1, "0");
  rounds.renderRoundsPanel(true);
  assert.equal(note(), "Use a whole number from 1 to 180.");
  leave(1);
  for (const state of ["running", "timesup"]) {
    S.state = state;
    rounds.renderRoundsPanel(true);
    assert.equal(note(), "Changes apply from the next round.");
  }
});

test("stored lengths that can't be read or don't fit are left for the defaults", () => {
  for (const value of ["{not json", "[20, 10]", "[20, 10, 0]", "[20, 10, 2.5]", '"20,10,10"']) {
    localStorage.setItem("unstuck-rounds", value);
    assert.deepEqual(rounds.storedRounds(), DEFAULT_ROUND_MIN, value);
  }
  localStorage.setItem("unstuck-rounds", "[20, 10, 10]");
  storage.refuses.add("getItem");
  assert.deepEqual(rounds.storedRounds(), DEFAULT_ROUND_MIN);
});
