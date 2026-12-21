import assert from "node:assert/strict";
import { test } from "node:test";
import { MIN } from "./browser.js";

const { statsFor } = await import("../js/share.js");

/** Local time today, so the clock times on the image don't depend on the time zone. */
const at = (h, m, s = 0) => new Date(2026, 0, 5, h, m, s).getTime();

const problem = (n, start, end, extra = {}) => ({ n, name: "", start, end, away: 0, round: 1, solved: false, ...extra });
const work = (start, end, problems = [], away = 0) => ({ type: "work", start, end, away, problems, extraMin: 0 });
const rest = (start, end) => ({ type: "rest", start, end });

/** Two problems done, a rest, a work block of a few seconds, and a problem being worked on now. */
const session = () => [
  work(at(9, 0), at(9, 50), [
    problem(1, at(9, 0), at(9, 20), { name: "Two sum", round: 2, solved: true }),
    problem(2, at(9, 20), at(9, 50), { round: 3 }),
  ]),
  rest(at(9, 50), at(10, 0)),
  work(at(10, 0), at(10, 0, 10)),
  work(at(10, 0, 10), null, [problem(3, at(10, 0, 10), null)]),
];
const NOW = at(10, 30, 10);

test("the counts leave out the problem being worked on now", () => {
  const s = statsFor(session(), "Graphs", NOW);
  assert.deepEqual(
    { done: s.done, solved: s.solved, withSolution: s.withSolution, topic: s.topic, date: s.date },
    { done: 2, solved: 1, withSolution: 1, topic: "Graphs", date: at(9, 0) },
  );
});

test("work time adds up the work blocks, the open one so far, and not the rest", () => {
  assert.equal(statsFor(session(), "", NOW).work, 80 * MIN + 10000);
});

test("time away from the page isn't work", () => {
  const blocks = [work(at(9, 0), at(10, 0), [], 25 * MIN)];
  assert.equal(statsFor(blocks, "", NOW).work, 35 * MIN);
});

test("each finished problem has its name or number, its result and its time", () => {
  assert.deepEqual(statsFor(session(), "", NOW).problems, [
    { name: "Two sum", solved: true, result: "Solved · round 2", time: "20m" },
    { name: "Problem 2", solved: false, result: "With solution", time: "30m" },
  ]);
});

test("the timeline is numbered as in the history and drops a short empty block", () => {
  assert.deepEqual(
    statsFor(session(), "", NOW).blocks.map(({ label, note, time, rest }) => ({ label, note, time, rest })),
    [
      { label: "Work 1", note: "09:00 – 09:50 · 2 problems", time: "50m", rest: false },
      { label: "Rest 1", note: "09:50 – 10:00", time: "10m", rest: true },
      { label: "Work 3", note: "10:00 – 10:30", time: "30m", rest: false },
    ],
  );
});

test("a session of one short block still shows that block", () => {
  const blocks = statsFor([work(at(9, 0), at(9, 0, 5))], "", NOW).blocks;
  assert.deepEqual(blocks.map((b) => [b.label, b.time]), [["Work 1", "1m"]]);
});

test("an empty session is dated now and has nothing in it", () => {
  assert.deepEqual(statsFor([], "", NOW), {
    date: NOW, work: 0, done: 0, solved: 0, withSolution: 0, topic: "", problems: [], blocks: [],
  });
});
