import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { MIN, freshPage, isAlarmShowing, pass, prompts } from "./browser.js";

const { S, doneTotal, numberOf, problemTime, renameSet, setCurrentSet, solvedTotal, sumBlocks, ui } = await import("../js/state.js");
const { plannedTime } = await import("../js/rounds.js");
const { actions } = await import("../js/timer.js");

const worked = () => sumBlocks("work", Date.now()) / MIN;
const rested = () => sumBlocks("rest", Date.now()) / MIN;
const problems = () => S.blocks.flatMap((b) => b.problems ?? []);

beforeEach(() => freshPage());

test("a round runs for its length, then time is up", () => {
  actions.startSession();
  assert.equal(S.state, "ready");
  actions.startProblem();
  assert.equal(S.state, "running");
  pass(14.99);
  assert.equal(S.state, "running");
  pass(0.01);
  assert.equal(S.state, "timesup");
  assert.ok(isAlarmShowing());
});

test("seeing the solution asks first, and the round keeps running meanwhile", () => {
  actions.startSession();
  actions.startProblem();
  pass(4);
  actions.giveUp();
  assert.deepEqual([S.state, ui.askGiveUp], ["running", true]);
  actions.keepTrying();
  assert.deepEqual([S.state, ui.askGiveUp], ["running", false]);
  actions.giveUp();
  pass(11);
  assert.deepEqual([S.state, ui.askGiveUp, isAlarmShowing()], ["timesup", false, true]);
});

test("giving up in round 1 stops the round and counts as done with the solution", () => {
  actions.startSession();
  actions.startProblem();
  pass(4);
  actions.giveUp();
  actions.seeSolution();
  assert.equal(S.state, "running"); // a double tap isn't an answer
  pass(1);
  actions.seeSolution();
  assert.deepEqual([S.state, ui.askGiveUp], ["solution", false]);
  pass(19); // reading it: no alarm for the round that was stopped
  assert.deepEqual([S.state, isAlarmShowing()], ["solution", false]);
  actions.finish();
  const [p] = problems();
  assert.deepEqual([S.state, p.round, p.solved, p.end - p.start], ["ready", 1, false, 24 * MIN]);
  assert.deepEqual([doneTotal(), solvedTotal()], [1, 0]);
});

test("giving up when time is up silences the alarm", () => {
  actions.startSession();
  actions.startProblem();
  pass(15);
  actions.giveUp();
  assert.ok(!isAlarmShowing());
  actions.keepTrying();
  assert.equal(S.state, "timesup");
  actions.giveUp();
  pass(1);
  actions.seeSolution();
  assert.equal(S.state, "solution");
});

test("popups close when time is up, so the buttons can be seen", () => {
  actions.startSession();
  actions.startProblem();
  actions.openHelp();
  actions.openHowto();
  actions.openShowcase();
  actions.openInvite();
  pass(15);
  assert.deepEqual([ui.helpOpen, ui.howtoOpen, ui.showcaseOpen, ui.inviteOpen], [false, false, false, false]);
});

test("rounds go 15, 10, 5 minutes; after the third the problem is finished with the solution", () => {
  actions.startSession();
  actions.startProblem();
  for (const minutes of [15, 10, 5]) {
    assert.equal(S.roundTotal, minutes * MIN);
    pass(minutes);
    assert.equal(S.state, "timesup");
    if (S.round < 3) actions.nextRound();
  }
  actions.finish();
  assert.equal(S.state, "ready");
  assert.ok(!isAlarmShowing());
  const [p] = problems();
  assert.deepEqual([p.round, p.solved, p.end - p.start], [3, false, 30 * MIN]);
  assert.deepEqual([doneTotal(), solvedTotal()], [1, 0]);
});

test("+5 min runs the same round on, is counted, and starts over in the next round", () => {
  actions.startSession();
  actions.startProblem();
  pass(15);
  actions.extend();
  assert.deepEqual([S.state, S.round, S.ext, S.roundTotal], ["running", 1, 1, 5 * MIN]);
  pass(5);
  actions.extend();
  assert.deepEqual([S.ext, S.blocks[0].extraMin], [2, 10]);
  pass(5);
  actions.nextRound();
  assert.deepEqual([S.round, S.ext, S.blocks[0].extraMin], [2, 0, 10]);
});

test("solving stops the round: its alarm doesn't go off later", () => {
  actions.startSession();
  actions.startProblem();
  pass(4);
  actions.solved();
  pass(60);
  assert.equal(S.state, "ready");
  assert.ok(!isAlarmShowing());
  assert.deepEqual([doneTotal(), solvedTotal()], [1, 1]);
});

test("the next problem gets its whole round, not what was left of the last one", () => {
  actions.startSession();
  actions.startProblem();
  pass(4);
  actions.solved();
  actions.startProblem();
  pass(14);
  assert.equal(S.state, "running");
  pass(1);
  assert.equal(S.state, "timesup");
});

test("work and rest are timed separately, and the history stays open after a rest", () => {
  actions.startSession();
  actions.startProblem();
  pass(6);
  actions.solved();
  actions.rest();
  assert.ok(ui.logOpen);
  pass(15);
  assert.deepEqual([worked(), rested()], [6, 15]);
  actions.backToWork();
  assert.ok(ui.logOpen);
  actions.startProblem();
  pass(3);
  actions.solved();
  assert.deepEqual([worked(), rested()], [9, 15]);
  assert.deepEqual(S.blocks.map((b) => b.type), ["work", "rest", "work"]);
  assert.deepEqual(problems().map((p) => p.n), [1, 2]);
});

test("ending a session asks first, then stops the clock and keeps the summary", () => {
  actions.startSession();
  pass(8);
  prompts.answer = false;
  actions.endSession();
  assert.equal(S.state, "ready");
  prompts.answer = true;
  actions.endSession();
  assert.equal(S.state, "done");
  pass(30);
  assert.equal(worked(), 8);
});

test("Done asks first, and only a yes clears the session", () => {
  actions.startSession();
  actions.endSession();
  prompts.answer = false;
  prompts.asked = [];
  actions.finishSession();
  assert.equal(prompts.asked.length, 1);
  assert.deepEqual([S.state, S.blocks.length], ["done", 1]);
  prompts.answer = true;
  actions.finishSession();
  assert.deepEqual([S.state, S.blocks.length], ["idle", 0]);
});

test("the clock counts the problem across rounds and extra time, and the session between problems", () => {
  const onProblem = () => problemTime(Date.now()) / MIN;
  actions.startSession();
  pass(7);
  assert.equal(problemTime(Date.now()), null);
  actions.startProblem();
  pass(15);
  actions.nextRound();
  pass(10);
  actions.nextRound();
  pass(5);
  assert.equal(onProblem(), 30);
  assert.equal(plannedTime(), 30 * MIN);
  actions.extend();
  pass(5);
  actions.extend();
  pass(2);
  assert.equal(onProblem(), 37);
  actions.finish();
  assert.equal(problemTime(Date.now()), null);
  assert.equal(worked(), 44);
});

test("a set goes on to the next problems, across a rest, until it's changed", () => {
  actions.startSession();
  setCurrentSet("black-jack");
  actions.startProblem();
  actions.solved();
  actions.rest();
  actions.backToWork();
  actions.startProblem();
  actions.solved();
  setCurrentSet("card-games");
  actions.startProblem();
  assert.deepEqual(problems().map((p) => p.set), ["black-jack", "black-jack", "card-games"]);
  assert.deepEqual(problems().map((p) => numberOf(p)), [1, 2, 1]);
});

test("a set typed once the problem has started counts for that problem too", () => {
  actions.startSession();
  actions.startProblem();
  setCurrentSet("Chapter 3");
  actions.solved();
  actions.startProblem();
  assert.deepEqual(problems().map((p) => p.set), ["Chapter 3", "Chapter 3"]);
});

test("renaming a set renames its problems, and the next ones follow if it's the latest", () => {
  actions.startSession();
  setCurrentSet("blak-jack");
  actions.startProblem();
  actions.solved();
  renameSet([1], "black-jack");
  actions.startProblem();
  assert.deepEqual(problems().map((p) => p.set), ["black-jack", "black-jack"]);
  actions.solved();
  setCurrentSet("card-games");
  renameSet([1, 2], "Black jack");
  assert.equal(S.set, "card-games");
});

test("a new session starts without a set", () => {
  actions.startSession();
  setCurrentSet("black-jack");
  actions.endSession();
  actions.finishSession();
  actions.startSession();
  assert.equal(S.set, "");
});
