import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  audio,
  freshPage,
  isAlarmShowing,
  localStorage,
  MIN,
  notifications,
  pass,
  prompts,
} from "./helpers/browser.js";

const { S, doneTotal, numberOf, setCurrentSet, solvedTotal, sumBlocks, ui } = await import("../js/state.js");
const { actions, rearmAlarm, resumeTimer, timesUp } = await import("../js/timer.js");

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

test("a round's timer that fires after the round has ended changes nothing", () => {
  actions.startSession();
  timesUp();
  assert.deepEqual([S.state, isAlarmShowing()], ["ready", false]);
  actions.startProblem();
  actions.solved();
  timesUp();
  assert.deepEqual([S.state, isAlarmShowing()], ["ready", false]);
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
  assert.deepEqual(
    S.blocks.map((b) => b.type),
    ["work", "rest", "work"],
  );
  assert.deepEqual(
    problems().map((p) => p.n),
    [1, 2],
  );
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
  assert.deepEqual(
    problems().map((p) => p.set),
    ["black-jack", "black-jack", "card-games"],
  );
  assert.deepEqual(
    problems().map((p) => numberOf(p)),
    [1, 2, 1],
  );
});

test("a new session starts without a set", () => {
  actions.startSession();
  setCurrentSet("black-jack");
  actions.endSession();
  actions.finishSession();
  actions.startSession();
  assert.equal(S.set, "");
});

test("a round's alarm is set to ring when the round ends", () => {
  actions.startSession();
  actions.startProblem();
  assert.equal(audio.tones[0].at, 15 * 60);
});

test("after a refresh, the first click sets the alarm again for the time that's left", () => {
  actions.startSession();
  rearmAlarm();
  assert.equal(audio.tones.length, 0); // no round running
  actions.startProblem();
  pass(5);
  audio.tones = [];
  rearmAlarm();
  assert.equal(audio.tones[0].at, 10 * 60);
});

test("a session put back after time was up shows the alarm again", () => {
  actions.startSession();
  actions.startProblem();
  S.state = "timesup";
  resumeTimer();
  assert.ok(isAlarmShowing());
});

test("time's up is also a notification when the page isn't in front", (t) => {
  t.mock.method(document, "hasFocus", () => false);
  actions.startSession();
  assert.equal(notifications.asked, 1); // starting a session asks once
  Notification.permission = "granted";
  actions.startProblem();
  for (const minutes of [15, 10, 5]) {
    pass(minutes);
    if (S.round < 3) actions.nextRound();
  }
  assert.deepEqual(
    notifications.shown.map((n) => n.options.body),
    [
      "Round 1 is over. Still stuck? That's fine, you can look a little further now.",
      "Round 2 is over. Still stuck? That's fine, you can look a little further now.",
      "You gave it a fair try. Now read the solution and move on.",
    ],
  );
});

test("Settings opens with the round fields, and puts the cursor in the first one", () => {
  actions.toggleSettings();
  assert.equal(ui.settingsOpen, true);
  pass(0.001);
  assert.equal(document.activeElement, document.getElementById("r1"));
  actions.toggleSettings();
  assert.equal(ui.settingsOpen, false);
});

test("the history and the popups open and close, and opening the guide counts as seeing it", () => {
  actions.toggleLog();
  assert.equal(ui.logOpen, true);
  actions.toggleLog();
  assert.equal(ui.logOpen, false);
  const popups = { Help: "helpOpen", Howto: "howtoOpen", Showcase: "showcaseOpen", Invite: "inviteOpen" };
  for (const [name, flag] of Object.entries(popups)) {
    actions[`open${name}`]();
    assert.equal(ui[flag], true, name);
    actions[`close${name}`]();
    assert.equal(ui[flag], false, name);
  }
  assert.equal(localStorage.getItem("unstuck-help-seen"), "10");
});
