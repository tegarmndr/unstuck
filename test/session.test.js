import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { freshPage, isAlarmShowing, localStorage, locks, MIN, pass, prompts } from "./helpers/browser.js";

const { STORAGE_KEYS } = await import("../js/config.js");
const { S, findProblem, sumBlocks, ui } = await import("../js/state.js");
const { actions } = await import("../js/timer.js");
const { sessionKeeper } = await import("../js/session.js");

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.session));
const worked = () => sumBlocks("work", Date.now()) / MIN;
const rested = () => sumBlocks("rest", Date.now()) / MIN;
const left = () => (S.endAt - Date.now()) / MIN;

let page; // what the page that's open now keeps of the session
let restored; // what it told the page about the restored session, or null

/** Opens the page. Each load keeps the session on its own, as in a browser. */
async function open() {
  page = sessionKeeper();
  restored = null;
  page.initSession((r) => (restored = r));
}

/** Closes the page and opens it again after this many minutes. */
async function reopenAfter(minutes) {
  page.saveSession();
  freshPage(Date.now() + minutes * MIN);
  await open();
}

beforeEach(async () => {
  localStorage.clear();
  freshPage();
  await open();
});

test("nothing is stored or restored without a session", async () => {
  assert.equal(stored(), null);
  await reopenAfter(1);
  assert.deepEqual([S.state, restored], ["idle", null]);
});

test("a running round goes on after a refresh, and still ends on time", async () => {
  actions.startSession();
  actions.startProblem();
  findProblem(1).name = "Two Sum";
  pass(4);
  await reopenAfter(1);
  assert.deepEqual(restored, { timeAway: false });
  assert.deepEqual([S.state, left(), worked(), findProblem(1).name], ["running", 10, 5, "Two Sum"]);
  pass(10);
  assert.equal(S.state, "timesup");
});

test("a round that ended while away shows that time is up", async () => {
  actions.startSession();
  actions.startProblem();
  await reopenAfter(25);
  assert.deepEqual([S.state, worked(), restored.timeAway], ["timesup", 25, false]);
  assert.ok(isAlarmShowing());
});

test("a long time away isn't counted, and the round goes on from where it was", async () => {
  actions.startSession();
  actions.startProblem();
  pass(4);
  await reopenAfter(120);
  assert.deepEqual([S.state, left(), worked(), restored.timeAway], ["running", 11, 4, true]);
  pass(2);
  actions.solved();
  const p = findProblem(1);
  assert.equal((p.end - p.start - p.away) / MIN, 6);
});

test("while a round runs, the 30 minutes start at its end", async () => {
  actions.startSession();
  actions.startProblem();
  await reopenAfter(45);
  assert.deepEqual([S.state, restored.timeAway], ["timesup", false]);

  localStorage.clear();
  freshPage();
  await open();
  actions.startSession();
  actions.startProblem();
  await reopenAfter(46);
  assert.deepEqual([S.state, restored.timeAway], ["running", true]);
});

test("between problems, a long time away comes off the work time only", async () => {
  actions.startSession();
  actions.startProblem();
  pass(7);
  actions.solved();
  await reopenAfter(31);
  assert.deepEqual([S.state, worked(), findProblem(1).away], ["ready", 7, 0]);
});

test("rest always counts", async () => {
  actions.startSession();
  pass(5);
  actions.rest();
  await reopenAfter(90);
  assert.deepEqual([S.state, worked(), rested(), restored.timeAway, ui.logOpen], ["rest", 5, 90, false, true]);
});

test("the summary stays until Done, which removes the stored session", async () => {
  actions.startSession();
  pass(5);
  actions.endSession();
  await reopenAfter(300);
  assert.deepEqual([S.state, worked(), ui.logOpen], ["done", 5, true]);
  prompts.answer = true;
  actions.finishSession();
  page.saveSession();
  assert.equal(stored(), null);
});

test("after more than 6 hours away, the page starts over without the session", async () => {
  actions.startSession();
  actions.startProblem();
  pass(4);
  await reopenAfter(6 * 60 + 1);
  assert.deepEqual([S.state, restored], ["idle", { expired: true }]);
  assert.equal(stored(), null);
});

test("6 hours away, but not more, still goes on", async () => {
  actions.startSession();
  pass(5);
  actions.rest();
  await reopenAfter(6 * 60);
  assert.deepEqual([S.state, restored.timeAway], ["rest", false]);
});

test("after a crash, at most the last few seconds are unknown", () => {
  actions.startSession();
  pass(3);
  assert.ok(Date.now() - stored().seenAt <= 5000);
});

test("stored data that doesn't fit is ignored", async () => {
  actions.startSession();
  actions.startProblem();
  page.saveSession();
  const good = stored();
  const broken = {
    "another version": (s) => (s.version = 0),
    "no blocks": (s) => (s.blocks = []),
    "unknown state": (s) => (s.state = "paused"),
    "a round without an open problem": (s) => (s.blocks[0].problems = []),
    "ready with an open problem": (s) => (s.state = "ready"),
    "a problem number that's text": (s) => (s.blocks[0].problems[0].n = "<b>1</b>"),
    "a time that's text": (s) => (s.blocks[0].start = "now"),
    "no round": (s) => (s.round = 0),
    "a set that's not text": (s) => (s.blocks[0].problems[0].set = 1),
    "a set name that's too long": (s) => (s.set = "x".repeat(41)),
  };
  const cases = Object.entries(broken).map(([name, change]) => {
    const s = structuredClone(good);
    change(s);
    return [name, JSON.stringify(s)];
  });
  for (const [name, text] of [["not JSON", "{"], ["null", "null"], ...cases]) {
    freshPage();
    localStorage.setItem(STORAGE_KEYS.session, text);
    await open();
    assert.equal(S.state, "idle", name);
  }
  // and the untouched one does fit, so the cases above fail for the right reason
  freshPage();
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(good));
  await open();
  assert.equal(S.state, "running");
});

test("reading the solution comes back without an alarm", async () => {
  actions.startSession();
  actions.startProblem();
  pass(3);
  actions.giveUp();
  pass(1);
  actions.seeSolution();
  await reopenAfter(5);
  assert.deepEqual([S.state, isAlarmShowing(), worked()], ["solution", false, 9]);
  actions.finish();
  assert.deepEqual([S.state, S.blocks[0].problems[0].solved], ["ready", false]);
});

test("a second tab leaves the stored session alone until the first one closes", async () => {
  actions.startSession();
  actions.startProblem();
  page.saveSession();
  const first = structuredClone(stored());

  // The second tab: its own state, but the first tab still holds the lock
  Object.assign(S, { state: "idle", blocks: [] });
  await open();
  page.saveSession();
  assert.deepEqual([S.state, page.isSaved(), stored()], ["idle", false, first]);

  locks.release();
  assert.deepEqual([S.state, page.isSaved()], ["running", true]);
});

test("a browser without Web Locks keeps the session right away", async (t) => {
  actions.startSession();
  actions.startProblem();
  page.saveSession();
  const { locks } = navigator;
  delete navigator.locks;
  t.after(() => Object.defineProperty(navigator, "locks", { value: locks, configurable: true, writable: true }));

  Object.assign(S, { state: "idle", blocks: [] });
  await open();
  assert.deepEqual([S.state, page.isSaved(), restored], ["running", true, { timeAway: false }]);
});

test("the set is still there after a refresh", async () => {
  actions.startSession();
  const { setCurrentSet } = await import("../js/state.js");
  setCurrentSet("black-jack");
  actions.startProblem();
  await reopenAfter(1);
  assert.deepEqual([S.set, findProblem(1).set], ["black-jack", "black-jack"]);
});

test("a session stored before sets existed is put back without one", async () => {
  actions.startSession();
  actions.startProblem();
  page.saveSession();
  const old = stored();
  delete old.set;
  delete old.blocks[0].problems[0].set;
  freshPage();
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(old));
  await open();
  assert.deepEqual([S.state, S.set], ["running", ""]);
});
