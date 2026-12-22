import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { freshPage, MIN, pass } from "./helpers/browser.js";

const { S, problemTime, renameSet, setCurrentSet, sumBlocks } = await import("../js/state.js");
const { actions } = await import("../js/timer.js");

const worked = () => sumBlocks("work", Date.now()) / MIN;
const problems = () => S.blocks.flatMap((b) => b.problems ?? []);

beforeEach(() => freshPage());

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
  actions.extend();
  pass(5);
  actions.extend();
  pass(2);
  assert.equal(onProblem(), 37);
  actions.finish();
  assert.equal(problemTime(Date.now()), null);
  assert.equal(worked(), 44);
});

test("a set typed once the problem has started counts for that problem too", () => {
  actions.startSession();
  actions.startProblem();
  setCurrentSet("Chapter 3");
  actions.solved();
  actions.startProblem();
  assert.deepEqual(
    problems().map((p) => p.set),
    ["Chapter 3", "Chapter 3"],
  );
});

test("renaming a set renames its problems, and the next ones follow if it's the latest", () => {
  actions.startSession();
  setCurrentSet("blak-jack");
  actions.startProblem();
  actions.solved();
  renameSet([1], "black-jack");
  actions.startProblem();
  assert.deepEqual(
    problems().map((p) => p.set),
    ["black-jack", "black-jack"],
  );
  actions.solved();
  setCurrentSet("card-games");
  renameSet([1, 2], "Black jack");
  assert.equal(S.set, "card-games");
});
