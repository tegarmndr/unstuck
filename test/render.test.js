import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { freshPage, MIN, pass, START } from "./helpers/browser.js";
import { freshPip, pip, settle } from "./helpers/pip.js";

const { render, tick } = await import("../js/render.js");
const { S, setCurrentSet, ui } = await import("../js/state.js");
const { actions } = await import("../js/timer.js");
const miniModule = await import("../js/mini.js");
const { closeMini } = miniModule;

const $ = (id) => document.getElementById(id);
const text = (id) => $(id).textContent;
/** The buttons shown, by what they do and what they say. */
const buttons = (root = $("actions")) =>
  [...root.querySelectorAll("button")].map((b) => `${b.dataset.action}: ${b.textContent.trim()}`);
const ring = () => Number($("ringFg").style.strokeDashoffset);
const RING = 691.15;

/** A session with its first problem started. With `named`, it's in that set. */
function startProblem(set) {
  actions.startSession();
  if (set) setCurrentSet(set);
  actions.startProblem();
}

beforeEach(() => {
  freshPage();
  closeMini();
  freshPip();
  pip.fail = true; // no mini timer window unless a test opens one
  forgetHistory();
});

/**
 * The history is only redrawn when it changes, but each test starts on a fresh page, where it's
 * empty. So each test first draws one no test draws, and the next history counts as a change.
 */
function forgetHistory() {
  S.blocks = [{ type: "rest", start: 0, end: 0 }];
  ui.logOpen = true;
  tick();
  freshPage();
}

test("before a session: Start session, the first round's length, and nothing else open", () => {
  render();
  assert.equal(document.body.dataset.state, "idle");
  assert.deepEqual(buttons(), ["startSession: Start session"]);
  assert.ok($("actions").querySelector("button svg"), "the page's buttons have icons");
  assert.equal(text("countdown"), "15:00");
  assert.equal(text("phase"), "Not started");
  assert.equal(text("problemLabel"), "Timer not started");
  assert.equal(ring(), 0, "the ring is full");
  assert.equal(document.title, "Unstuck");
  assert.equal($("setField").hidden, true);
  assert.equal($("summary").hidden, true);
  assert.ok($("summary").classList.contains("empty"));
  assert.equal($("logBtn").getAttribute("aria-expanded"), "false");
  assert.equal($("pips").hidden, false);
  assert.deepEqual(
    [...$("pips").children].map((p) => p.textContent),
    ["Round 115 min", "Round 210 min", "Round 35 min"],
  );
});

test("the clock and time zone in the header", () => {
  render();
  const now = new Date(START);
  const hh = (n) => String(n).padStart(2, "0");
  assert.equal(text("clock"), `${hh(now.getHours())}:${hh(now.getMinutes())}:${hh(now.getSeconds())}`);
  assert.match(text("tz"), / · UTC[+-]\d\d:\d\d$/);
});

test("the Mini timer switch says whether it's on", () => {
  render();
  assert.equal($("miniWrap").hidden, false, "this browser has the mini timer");
  assert.equal(document.querySelector('[data-action="toggleMini"]').getAttribute("aria-checked"), "true");
  assert.equal(text("miniState"), "On");
  actions.toggleMini();
  render();
  assert.equal(document.querySelector('[data-action="toggleMini"]').getAttribute("aria-checked"), "false");
  assert.equal(text("miniState"), "Off");
  actions.toggleMini();
});

test("between problems: Start timer, Rest, End session, the set field, and the tally", () => {
  actions.startSession();
  render();
  assert.deepEqual(buttons(), ["startProblem: Start timer", "rest: Rest", "endSession: End session"]);
  assert.equal(text("phase"), "Ready to start");
  assert.equal(text("problemLabel"), "0 problems · 0 solved");
  assert.equal($("setField").hidden, false);
});

test("the set field shows the set, but not over what's being typed in it", () => {
  actions.startSession();
  setCurrentSet("Maths");
  render();
  assert.equal($("setInput").value, "Maths");

  $("setInput").focus();
  $("setInput").value = "Mat";
  setCurrentSet("English");
  render();
  assert.equal($("setInput").value, "Mat");
});

test("during a round: Solved and See the solution, the countdown, the ring and the tab title", () => {
  startProblem();
  render();
  assert.deepEqual(buttons(), ["solved: Solved", "giveUp: See the solution"]);
  assert.equal(text("countdown"), "15:00");
  assert.equal(text("phase"), "Round 1");
  assert.equal(text("problemLabel"), "Problem 1 · ");
  assert.equal($("setField").hidden, false, "a set can still be typed once the problem has started");
  assert.ok($("pips").children[0].classList.contains("cur"));

  pass(5);
  tick();
  assert.equal(text("countdown"), "10:00");
  assert.equal(text("problemClock"), "00:05:00");
  assert.equal(text("session"), "00:05:00");
  assert.equal(document.title, "10:00 · Round 1 · Unstuck");
  assert.ok(Math.abs(ring() - RING / 3) < 0.01, "a third of the ring is used");
  assert.ok(!document.body.classList.contains("lastmin"));

  pass(9.5);
  tick();
  assert.ok(document.body.classList.contains("lastmin"), "the last minute");
});

test("the set of the problem being worked on shows next to it", () => {
  startProblem("Chapter 3");
  render();
  assert.equal(text("setName"), "Chapter 3 · ");
  assert.equal($("setName").title, "Chapter 3");
  actions.solved();
  render();
  assert.equal(text("setName"), "", "between problems there's no problem to show it with");
});

test("extra time shows on the round, and past the planned rounds the problem's time turns to the warning", () => {
  startProblem();
  pass(15);
  actions.extend();
  render();
  assert.equal(text("phase"), "Round 1 · +5\u00a0min"); // kept on one line
  assert.equal($("pips").children[0].textContent, "Round 115 min · +5\u00a0min");
  pass(5);
  actions.extend();
  render();
  assert.equal(text("phase"), "Round 1 · +5\u00a0×2");
  assert.ok(!$("problemWrap").classList.contains("over"), "20 minutes, of 30 planned");

  pass(5);
  for (let i = 0; i < 3; i++) {
    actions.extend();
    pass(5);
  }
  actions.extend();
  pass(1);
  tick();
  assert.ok($("problemWrap").classList.contains("over"), "36 minutes, of 30 planned");
});

test("asked whether to see the solution: Keep trying, or Yes", () => {
  startProblem();
  actions.giveUp();
  render();
  assert.equal($("actions").querySelector(".ask").textContent, "Stop here and see the solution?");
  assert.deepEqual(buttons(), ["keepTrying: Keep trying", "seeSolution: Yes, see the solution"]);
});

test("time's up in rounds 1 and 2: the next round, more time, Solved, or the solution", () => {
  startProblem();
  pass(15);
  render();
  assert.deepEqual(buttons(), [
    "nextRound: Go to round 2",
    "extend: Think 5 more min",
    "solved: Solved",
    "giveUp: See the solution",
  ]);
  assert.equal(text("countdown"), "00:00");
  assert.equal(text("phase"), "Time's up");
  assert.equal(document.title, "⏰ Time's up · Unstuck");
  assert.equal(ring(), RING, "the ring is empty");
  assert.ok($("pips").children[0].classList.contains("done"));
});

test("time's up in round 3: more time, or finish with the solution", () => {
  startProblem();
  pass(15);
  actions.nextRound();
  pass(10);
  actions.nextRound();
  pass(5);
  render();
  assert.deepEqual(buttons(), ["extend: Think 5 more min", "finish: Finish problem"]);
  assert.equal(text("phase"), "Time for the solution");
  assert.deepEqual(
    [...$("pips").children].map((p) => p.className.trim()),
    ["pip done", "pip done", "pip done"],
  );
});

test("reading the solution: Finish problem", () => {
  startProblem();
  pass(1);
  actions.giveUp();
  pass(1);
  actions.seeSolution();
  render();
  assert.deepEqual(buttons(), ["finish: Finish problem"]);
  assert.equal(text("phase"), "Time for the solution");
  assert.equal(document.title, "Time for the solution · Unstuck");
});

test("a round the timer missed ends on the next tick", () => {
  startProblem();
  S.endAt = Date.now() - 1; // as if the round's timer fired late
  tick();
  assert.equal(S.state, "timesup");
});

test("resting: Back to work, the rest's time, and the session paused", () => {
  actions.startSession();
  pass(20);
  actions.rest();
  pass(5);
  render();
  assert.deepEqual(buttons(), ["backToWork: Back to work"]);
  assert.equal(text("countdown"), "05:00");
  assert.equal(text("phase"), "Resting");
  assert.equal(text("problemLabel"), "Resting");
  assert.equal(text("sessionNote"), " · paused");
  assert.equal(document.title, "Resting · 05:00 · Unstuck");
  assert.equal($("pips").hidden, true);
  assert.equal($("summary").hidden, false, "the history opens by itself while resting");

  pass(60);
  tick();
  assert.equal(text("countdown"), "01:05:00", "past an hour, the hours show");
  assert.ok($("countdown").classList.contains("long"), "with smaller digits to fit the ring");
});

test("after the session: Done, the work time, and the tally", () => {
  startProblem();
  pass(10);
  actions.solved();
  pass(5);
  actions.endSession();
  render();
  assert.deepEqual(buttons(), ["finishSession: Done"]);
  assert.equal(text("countdown"), "15:00");
  assert.equal(text("phase"), "Session complete");
  assert.equal(text("problemLabel"), "1 problem · 1 solved");
  assert.equal(document.title, "Session complete · Unstuck");
  assert.equal($("pips").hidden, true);
});

test("a session of over an hour shows its hours when it's done", () => {
  actions.startSession();
  pass(75);
  actions.endSession();
  render();
  assert.equal(text("countdown"), "01:15:00");
});

// The history

/** Each row of the history: its label and what it says, and each problem or set under it. */
const history = () =>
  [...$("rows").querySelectorAll(".row, li:not(.set-problems)")].map((el) => {
    if (el.classList.contains("row")) return [...el.querySelectorAll("span")].map((s) => s.textContent).join(" | ");
    const input = el.querySelector("input");
    const name = input.value || `(${input.placeholder})`;
    const rest = [...el.querySelectorAll(":scope > span")].map((s) => s.textContent).join(" | ");
    return `${el.classList.contains("set-head") ? "# " : "  "}${name} | ${rest}`;
  });

test("the history: each block, its time and its problems", () => {
  startProblem();
  pass(10);
  actions.solved();
  actions.startProblem();
  pass(15);
  actions.extend();
  pass(2);
  actions.giveUp();
  pass(1);
  actions.seeSolution();
  actions.finish();
  actions.rest();
  pass(5);
  actions.backToWork();
  actions.startProblem();
  pass(3);
  // Away from the page for 2 of those minutes, which don't count
  S.blocks[2].away = 2 * MIN;
  S.blocks[2].problems[0].away = 2 * MIN;
  ui.logOpen = true;
  render();

  assert.equal($("summary").hidden, false);
  assert.ok(!$("summary").classList.contains("empty"));
  assert.equal($("logBtn").getAttribute("aria-expanded"), "true");
  assert.match(text("startedAt"), /^Started \d\d:\d\d$/);
  assert.equal(text("workTime"), "00:29:00");
  assert.equal(text("restTime"), "00:05:00");
  assert.deepEqual([text("problemCount"), text("solvedCount"), text("withSolutionCount")], ["2", "1", "1"]);

  const rows = history();
  assert.match(
    rows[0],
    /^Work 1 \| \d\d:\d\d – \d\d:\d\d \| 00:28:00 \| 2 problems · 1 solved · 1 with solution \| \+5 min extra time$/,
  );
  assert.deepEqual(rows.slice(1, 3), [
    "  (Problem 1) | Solved · round 1 | 00:10:00",
    "  (Problem 2) | With solution | 00:18:00",
  ]);
  assert.match(rows[3], /^Rest 1 \| \d\d:\d\d – \d\d:\d\d \| 00:05:00 \| $/);
  assert.match(
    rows[4],
    /^Work 2 \| \d\d:\d\d – now \| 00:01:00 \| 0 problems · 0 solved · 0 with solution \| 00:02:00 away, not counted$/,
  );
  assert.equal(rows[5], "  (Problem 3) | Round 1 · now | 00:01:00");
});

test("a rest that's still on says now", () => {
  actions.startSession();
  actions.rest();
  pass(3);
  render();
  assert.match(history()[1], /^Rest 1 \| \d\d:\d\d – now \| 00:03:00 \| now$/);
});

test("problem names show in the history", () => {
  startProblem();
  actions.solved();
  S.blocks[0].problems[0].name = "value_of_card";
  ui.logOpen = true;
  render();
  assert.equal($("rows").querySelector("[data-problem]").value, "value_of_card");
  assert.equal($("rows").querySelector("[data-problem]").getAttribute("aria-label"), "Name of problem 1");
});

test("with sets, problems are listed under their set, numbered from 1 in each", () => {
  startProblem("black-jack");
  pass(4);
  actions.solved();
  actions.startProblem();
  pass(6);
  actions.solved();
  setCurrentSet("card-games");
  actions.startProblem();
  pass(5);
  actions.solved();
  setCurrentSet("");
  actions.startProblem();
  pass(2);
  actions.solved();
  ui.logOpen = true;
  render();
  assert.deepEqual(history().slice(1), [
    "# black-jack | 2 problems · 2 solved | 00:10:00",
    "  (Problem 1) | Solved · round 1 | 00:04:00",
    "  (Problem 2) | Solved · round 1 | 00:06:00",
    "# card-games | 1 problem · 1 solved | 00:05:00",
    "  (Problem 1) | Solved · round 1 | 00:05:00",
    "# (No set) | 1 problem · 1 solved | 00:02:00",
    "  (Problem 1) | Solved · round 1 | 00:02:00",
  ]);
  assert.equal($("rows").querySelector("[data-set]").dataset.set, "1 2", "renaming the set renames both");
});

test("a set alone in its block doesn't repeat the block's count and time", () => {
  startProblem("black-jack");
  pass(4);
  actions.solved();
  actions.rest();
  actions.backToWork();
  ui.logOpen = true;
  render();
  assert.deepEqual(history().slice(1, 3), ["# black-jack |  | ", "  (Problem 1) | Solved · round 1 | 00:04:00"]);
  assert.equal(history().length, 5, "Work 1, its set, its problem, Rest 1, and Work 2 with no problems yet");
});

test("the history isn't redrawn while it hasn't changed, so a name can be typed", () => {
  startProblem();
  actions.solved();
  ui.logOpen = true;
  render();
  const input = $("rows").querySelector("[data-problem]");
  pass(1);
  tick();
  assert.equal($("rows").querySelector("[data-problem]"), input);
});

test("when the history changes while a name is typed, the typing and the cursor stay", () => {
  startProblem();
  actions.solved();
  ui.logOpen = true;
  render();
  const input = $("rows").querySelector("[data-problem]");
  input.focus();
  input.value = "value_of";
  input.setSelectionRange(2, 5);

  actions.startProblem(); // a new row
  render();
  const now = $("rows").querySelector("[data-problem]");
  assert.notEqual(now, input, "the list was redrawn");
  assert.equal(now.value, "value_of");
  assert.equal(document.activeElement, now);
  assert.deepEqual([now.selectionStart, now.selectionEnd], [2, 5]);
});

test("the same goes for a set's name", () => {
  startProblem("black-jack");
  actions.solved();
  actions.startProblem();
  ui.logOpen = true;
  render();
  const input = $("rows").querySelector("[data-set]");
  input.focus();
  input.value = "black";
  input.setSelectionRange(5, 5);

  actions.solved(); // the set's count changes
  render();
  const now = $("rows").querySelector("[data-set]");
  assert.notEqual(now, input, "the list was redrawn");
  assert.equal(now.value, "black");
  assert.equal(document.activeElement, now);
});

test("a name being typed in a row that's gone is let go", () => {
  startProblem();
  actions.solved();
  ui.logOpen = true;
  render();
  $("rows").querySelector("[data-problem]").focus();
  actions.finishSession();
  actions.startSession();
  actions.startProblem();
  S.problemNo = 7;
  S.blocks[0].problems[0].n = 7;
  ui.logOpen = true;
  render();
  assert.equal($("rows").querySelector("[data-problem]").dataset.problem, "7");
  assert.notEqual(document.activeElement, $("rows").querySelector("[data-problem]"));
});

// The mini timer

test("closed during a problem, the page says how to bring the mini timer back", () => {
  render();
  assert.equal($("miniNote").hidden, true, "not before a session");
  actions.startSession();
  render();
  assert.equal($("miniNote").hidden, true, "not before the first problem: Start timer opens it");
  actions.startProblem();
  render();
  assert.equal($("miniNote").hidden, false);
  actions.toggleMini();
  render();
  assert.equal($("miniNote").hidden, true, "not when it's off");
  actions.toggleMini();
});

/** Starts a session and a problem with the mini timer window open; returns its document. */
async function withMini(set) {
  pip.fail = false;
  startProblem(set);
  await settle();
  render();
  return miniModule.mini.document;
}
const miniText = (d, id) => d.getElementById(id).textContent;

test("the mini timer shows the problem's time, its set, the round and short buttons", async () => {
  const d = await withMini("black-jack");
  assert.equal($("miniNote").hidden, true, "it's open");
  assert.equal(d.body.dataset.state, "running");
  assert.equal(miniText(d, "mSession"), "Problem 1 · 00:00:00");
  assert.equal(miniText(d, "mSet"), "black-jack");
  assert.equal(miniText(d, "mCd"), "15:00");
  assert.equal(miniText(d, "mStatus"), "Round 1/3");
  assert.equal(d.getElementById("mBar").style.width, "100%");
  assert.deepEqual(buttons(d.getElementById("mActs")), ["solved: Solved", "giveUp: See the solution"]);
  assert.equal(d.getElementById("mActs").querySelector("svg"), null, "no icons, to fit");

  pass(14.5);
  tick();
  assert.equal(miniText(d, "mSession"), "Problem 1 · 00:14:30");
  assert.equal(d.getElementById("mBar").style.width, `${(0.5 / 15) * 100}%`);
  assert.ok(d.body.classList.contains("lastmin"));
});

test("the mini timer when asked about the solution, and when time's up", async () => {
  const d = await withMini();
  actions.giveUp();
  render();
  assert.equal(miniText(d, "mStatus"), "See the solution?");
  assert.deepEqual(buttons(d.getElementById("mActs")), ["keepTrying: Keep trying", "seeSolution: Yes, see it"]);
  assert.equal(d.getElementById("mActs").querySelector(".ask"), null);
  actions.keepTrying();

  pass(15);
  render();
  assert.equal(miniText(d, "mStatus"), "Round 1/3 · Time's up");
  assert.ok(d.body.classList.contains("alarm"), "it flashes with the page");
  assert.deepEqual(buttons(d.getElementById("mActs")), [
    "nextRound: Next round",
    "extend: +5 min",
    "solved: Solved",
    "giveUp: See the solution",
  ]);

  actions.nextRound();
  pass(10);
  actions.nextRound();
  pass(5);
  render();
  assert.equal(miniText(d, "mStatus"), "Round 3/3 · See the solution");

  actions.extend();
  pass(40); // past the planned 30 minutes
  actions.extend();
  render();
  assert.equal(miniText(d, "mStatus"), "Round 3/3 · +5\u00a0×2");
  assert.ok(d.getElementById("mSession").classList.contains("over"));
});

test("the mini timer while reading the solution, between problems, resting and done", async () => {
  const d = await withMini();
  pass(1);
  actions.giveUp();
  pass(1);
  actions.seeSolution();
  render();
  assert.equal(miniText(d, "mStatus"), "Round 1/3 · See the solution");

  actions.finish();
  render();
  assert.equal(miniText(d, "mSession"), "Session 00:02:00");
  assert.equal(miniText(d, "mSet"), "");
  assert.equal(miniText(d, "mStatus"), "Ready to start");
  assert.deepEqual(buttons(d.getElementById("mActs")), ["startProblem: Start timer"]);

  actions.rest();
  pass(3);
  render();
  assert.equal(miniText(d, "mSession"), "Session 00:02:00 · paused");
  assert.equal(miniText(d, "mStatus"), "Resting");
  assert.equal(miniText(d, "mCd"), "03:00");
});

test("the mini timer has nothing to say about a session that isn't there", async () => {
  const d = await withMini();
  S.state = "idle";
  render();
  assert.equal(miniText(d, "mSession"), "");
  assert.deepEqual(buttons(d.getElementById("mActs")), ["startSession: Start session"]);
  S.state = "done";
  render();
  assert.deepEqual(buttons(d.getElementById("mActs")), [], "Done is on the page, with the summary");
});
