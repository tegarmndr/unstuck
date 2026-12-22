import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { freshPage, localStorage, storage } from "./helpers/browser.js";

const { hasNewInGuide, initPopup, isFirstVisit, markHelpSeen, renderGuide, renderHelp } = await import("../js/help.js");
const { S, ui } = await import("../js/state.js");
const { t } = await import("../js/i18n.js");

const $ = (id) => document.getElementById(id);
const guide = () => $("guide").textContent;
const guideIn = (state, more = {}) => {
  Object.assign(S, { state, round: 1, ext: 0 }, more);
  renderGuide();
  return guide();
};

beforeEach(() => {
  freshPage();
  localStorage.clear();
  renderHelp(false);
});

// Who has seen the guide

test("a first visit: the guide opens by itself, and has nothing new to flag", () => {
  assert.equal(isFirstVisit(), true);
  assert.equal(hasNewInGuide(), false);
});

test("once it's been seen, it doesn't open again, until it has something new", () => {
  markHelpSeen();
  assert.equal(localStorage.getItem("unstuck-help-seen"), "10");
  assert.deepEqual([isFirstVisit(), hasNewInGuide()], [false, false]);

  localStorage.setItem("unstuck-help-seen", "1"); // stored before versions existed
  assert.deepEqual([isFirstVisit(), hasNewInGuide()], [false, true]);
});

test("without storage it doesn't nag", () => {
  storage.refuses.add("getItem");
  storage.refuses.add("setItem");
  assert.deepEqual([isFirstVisit(), hasNewInGuide()], [false, false]);
  markHelpSeen(); // and seeing it doesn't break anything
});

// The line under the buttons

test("the line under the buttons says what to do in each state", () => {
  assert.equal(guideIn("idle"), t("guide.idle"));
  assert.equal(guideIn("ready"), t("guide.ready", { r1: 15 }));
  for (const round of [1, 2, 3]) assert.equal(guideIn("running", { round }), t(`guide.round${round}`));
  assert.equal(guideIn("running", { ext: 1 }), t("guide.extra", { min: 5 }));
  assert.equal(guideIn("timesup", { round: 1 }), t("guide.timesUp1", { mins: 10, min: 5 }));
  assert.equal(guideIn("timesup", { round: 2 }), t("guide.timesUp2", { mins: 5, min: 5 }));
  assert.equal(guideIn("timesup", { round: 3 }), t("guide.outOfRounds"));
  assert.equal(guideIn("solution"), t("guide.solution"));
  assert.equal(guideIn("rest"), t("guide.rest"));
  assert.equal(guideIn("done"), t("guide.done"));
  assert.equal(guideIn("unknown"), "");
});

test("asked about the solution, it says that's fine", () => {
  ui.askGiveUp = true;
  assert.equal(guideIn("running"), "That's fine. Your history will show this problem as With solution.");
});

test("right after a session was put back, it says what to know first", () => {
  ui.restored = { expired: true };
  assert.equal(guideIn("idle"), t("restored.expired"));
  ui.restored = { timeAway: false };
  assert.equal(guideIn("running"), t("restored.running"));
  ui.restored = { timeAway: true };
  assert.equal(guideIn("running"), t("restored.runningAway"));
  assert.equal(guideIn("rest"), t("restored.away"));
  ui.restored = { timeAway: false };
  assert.equal(guideIn("rest"), t("guide.rest"), "nothing to know: what to do");
});

// How it works

test("How it works lists each round with its length, then what to do after", () => {
  renderHelp(true);
  assert.equal($("help").open, true);
  const rows = [...$("helpBody").querySelectorAll("tbody th")].map((th) => th.textContent);
  assert.deepEqual(rows, ["Round 115 min", "Round 210 min", "Round 35 min", t("help.after")]);
  assert.ok($("helpBody").querySelector('[data-action="openShowcase"]'));
  assert.ok($("helpBody").querySelector('[data-action="openHowto"]'));
});

test("its text isn't redrawn while it's the same, so a selection in it stays", () => {
  renderHelp(true);
  const table = $("helpBody").querySelector("table");
  renderHelp(true);
  assert.equal($("helpBody").querySelector("table"), table);
});

test("it opens again where the reader left off", () => {
  renderHelp(true);
  $("helpBody").scrollTop = 120;
  renderHelp(false);
  assert.equal($("help").open, false);
  $("helpBody").scrollTop = 0;
  renderHelp(true);
  assert.equal($("helpBody").scrollTop, 120);
});

test("the link flags what's new for a returning visitor, until the guide is open", () => {
  renderHelp(false);
  assert.equal($("helpNew").hidden, true, "a first visit has nothing new");
  localStorage.setItem("unstuck-help-seen", "9");
  renderHelp(false);
  assert.equal($("helpNew").hidden, false);
  renderHelp(true);
  assert.equal($("helpNew").hidden, true);
});

// Closing a popup

test("a popup closes on a click outside it or Escape, not when text selected in it is let go outside", () => {
  const dialog = document.createElement("dialog");
  const inside = document.createElement("p");
  dialog.append(inside);
  document.body.append(dialog);
  let closed = 0;
  initPopup(dialog, () => closed++);
  const press = (down, up) => {
    down.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    up.dispatchEvent(new Event("click", { bubbles: true }));
  };

  press(inside, dialog);
  press(inside, inside);
  assert.equal(closed, 0);
  press(dialog, dialog);
  assert.equal(closed, 1);

  inside.dispatchEvent(new Event("cancel", { bubbles: true, cancelable: true }));
  assert.equal(closed, 1, "a cancel from something inside isn't Escape");
  const escapeKey = new Event("cancel", { cancelable: true });
  dialog.dispatchEvent(escapeKey);
  assert.equal(closed, 2);
  assert.ok(escapeKey.defaultPrevented, "the page closes it, so it can draw the rest too");
});
