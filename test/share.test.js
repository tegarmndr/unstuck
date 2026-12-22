import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { freshPage, MIN, pass } from "./helpers/browser.js";
import { drawn } from "./helpers/canvas.js";

const { APP_URL } = await import("../js/config.js");
const { S } = await import("../js/state.js");
const { fillTopic, initShare, setShareFormat, shareActions, statsFor } = await import("../js/share.js");

/** Local time today, so the clock times on the image don't depend on the time zone. */
const at = (h, m, s = 0) => new Date(2026, 0, 5, h, m, s).getTime();

const problem = (n, start, end, extra = {}) => ({
  n,
  name: "",
  start,
  end,
  away: 0,
  round: 1,
  solved: false,
  ...extra,
});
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
    { name: "Two sum", set: "", solved: true, result: "Solved · round 2", time: "20m" },
    { name: "Problem 2", set: "", solved: false, result: "With solution", time: "30m" },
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
  assert.deepEqual(
    blocks.map((b) => [b.label, b.time]),
    [["Work 1", "1m"]],
  );
});

test("an empty session is dated now and has nothing in it", () => {
  assert.deepEqual(statsFor([], "", NOW), {
    date: NOW,
    work: 0,
    done: 0,
    solved: 0,
    withSolution: 0,
    topic: "",
    problems: [],
    sets: [],
    blocks: [],
  });
});

/** A set, a rest, the same set again, a problem in none, then another set. */
const withSets = () => [
  work(at(9, 0), at(9, 30), [
    problem(1, at(9, 0), at(9, 10), { set: "black-jack", name: "value_of_card", solved: true }),
    problem(2, at(9, 10), at(9, 30), { set: "black-jack" }),
  ]),
  rest(at(9, 30), at(9, 40)),
  work(at(9, 40), null, [
    problem(3, at(9, 40), at(9, 45), { set: "black-jack", solved: true }),
    problem(4, at(9, 45), at(9, 50), { solved: true }),
    problem(5, at(9, 50), at(10, 0), { set: "card-games", solved: true }),
    problem(6, at(10, 0), null, { set: "card-games" }),
  ]),
];

test("without sets there are no groups", () => {
  assert.deepEqual(statsFor(session(), "", NOW).sets, []);
});

test("problems are numbered from 1 in each set", () => {
  assert.deepEqual(
    statsFor(withSets(), "", NOW).problems.map((p) => p.name),
    ["value_of_card", "Problem 2", "Problem 3", "Problem 1", "Problem 1"],
  );
});

test("finished problems are grouped by set across rests, with the ones in none last", () => {
  assert.deepEqual(
    statsFor(withSets(), "", NOW).sets.map(({ name, other, note, time, problems }) => [
      name,
      other,
      note,
      time,
      problems.length,
    ]),
    [
      ["black-jack", false, "3 problems", "35m", 3],
      ["card-games", false, "1 problem", "10m", 1],
      ["Other problems", true, "1 problem", "5m", 1],
    ],
  );
});

test("the timeline says which sets each block worked on", () => {
  assert.deepEqual(
    statsFor(withSets(), "", NOW).blocks.map((b) => b.note),
    ["09:00 – 09:30 · 2 problems · black-jack", "09:30 – 09:40", "09:40 – 10:30 · 3 problems · black-jack, card-games"],
  );
});

// What the share buttons do with a session that has ended

const ended = () => [
  work(at(9, 0), at(9, 30), [
    problem(1, at(9, 0), at(9, 10), { set: "black-jack", name: "value_of_card", solved: true }),
    problem(2, at(9, 10), at(9, 30), { set: "black-jack" }),
  ]),
  rest(at(9, 30), at(9, 40)),
  work(at(9, 40), at(9, 50), [problem(3, at(9, 40), at(9, 50), { solved: true })]),
];

const $ = (id) => document.getElementById(id);
const status = () => $("shareStatus").textContent;

/** The browser's share sheet and clipboard, as far as the page uses them; each call is kept. */
let shared;
let copied;
function browserCan({ share = true, shareFiles = true, copy = true } = {}) {
  const define = (name, value) => Object.defineProperty(navigator, name, { value, configurable: true, writable: true });
  if (share) define("share", async (data) => shared.push(data));
  if (shareFiles) define("canShare", (data) => !!data.files);
  define("clipboard", {
    writeText: async (text) => {
      if (!copy) throw new Error("Not allowed");
      copied.push(text);
    },
  });
}

beforeEach(() => {
  freshPage();
  Object.assign(S, { state: "done", blocks: ended() });
  $("shareTopic").value = "";
  setShareFormat("summary");
  shared = [];
  copied = [];
});

afterEach(() => {
  for (const name of ["share", "canShare", "clipboard"]) delete navigator[name];
});

test("each image button says what's on its image, and an unknown one picks the summary", () => {
  const pressed = () =>
    [...document.querySelectorAll("[data-share-format]")].map((b) => b.getAttribute("aria-pressed"));
  setShareFormat("problems");
  assert.deepEqual(pressed(), ["false", "true", "false"]);
  assert.equal($("shareFormatNote").textContent, "Every problem's name, time and result. Story, 9:16.");
  setShareFormat("poster");
  assert.deepEqual(pressed(), ["true", "false", "false"]);
});

test("the copied summary is one line and the address, with the topic as typed", async () => {
  browserCan();
  $("shareTopic").value = "  Card games, with a topic much longer than forty characters  ";
  await shareActions.copyShareText();
  assert.deepEqual(copied, [
    `Today on Unstuck (Card games, with a topic much longer tha): 40m of focused practice · 3 problems · 2 solved on my own 💪\n${APP_URL}`,
  ]);
  assert.equal(status(), "Copied. Paste it anywhere.");
  pass(3.9 / 60);
  assert.equal(status(), "Copied. Paste it anywhere.");
  pass(0.2 / 60); // gone after 4 seconds
  assert.equal(status(), "");
});

test("the copied problems are listed by set, with the ones in none last", async () => {
  browserCan();
  setShareFormat("problems");
  await shareActions.copyShareText();
  assert.deepEqual(copied[0].split("\n").slice(1), [
    "",
    "black-jack (2 problems, 30m)",
    "• value_of_card: 10m (Solved · round 1)",
    "• Problem 2: 20m (With solution)",
    "",
    "Other problems (1 problem, 10m)",
    "• Problem 1: 10m (Solved · round 1)",
    "",
    APP_URL,
  ]);
});

test("without sets, the copied problems are one list", async () => {
  browserCan();
  S.blocks = session().slice(0, 2);
  setShareFormat("problems");
  await shareActions.copyShareText();
  assert.deepEqual(copied[0].split("\n").slice(1, -1), [
    "• Two sum: 20m (Solved · round 2)",
    "• Problem 2: 30m (With solution)",
  ]);
});

test("the copied timeline has a line for each block", async () => {
  browserCan();
  setShareFormat("timeline");
  await shareActions.copyShareText();
  assert.deepEqual(copied[0].split("\n").slice(1, -1), [
    "• Work 1: 30m (09:00 – 09:30 · 2 problems · black-jack)",
    "• Rest 1: 10m (09:30 – 09:40)",
    "• Work 2: 10m (09:40 – 09:50 · 1 problem)",
  ]);
});

test("a timeline of one short empty block is just the line and the address", async () => {
  browserCan();
  S.blocks = [work(at(9, 0), at(9, 0, 10))];
  setShareFormat("timeline");
  await shareActions.copyShareText();
  assert.equal(copied[0].split("\n").length, 3);
});

test("when the browser won't copy, the page says what to do instead", async () => {
  browserCan({ copy: false });
  await shareActions.copyShareText();
  assert.equal(status(), "Couldn't copy here. Try Download image instead.");
});

test("Share sends the image with the short text, named after the day and the shape", async () => {
  browserCan();
  setShareFormat("problems");
  await shareActions.shareSession();
  const [{ files, text }] = shared;
  assert.deepEqual(
    files.map((f) => [f.name, f.type]),
    [["unstuck-2026-01-05-problems.png", "image/png"]],
  );
  assert.equal(drawn.height, 1920);
  assert.equal(text, `Today on Unstuck: 40m of focused practice · 3 problems · 2 solved on my own 💪\n${APP_URL}`);
});

test("where the share sheet takes no images, Share sends the full text", async () => {
  browserCan({ shareFiles: false });
  setShareFormat("timeline");
  await shareActions.shareSession();
  assert.deepEqual(Object.keys(shared[0]), ["text"]);
  assert.ok(shared[0].text.includes("• Rest 1: 10m (09:30 – 09:40)"));
});

test("closing the share sheet says nothing, and a share that fails says what to do instead", async () => {
  browserCan();
  navigator.share = async () => {
    throw new DOMException("Cancelled", "AbortError");
  };
  await shareActions.shareSession();
  assert.equal(status(), "");
  navigator.share = async () => {
    throw new DOMException("Not allowed", "NotAllowedError");
  };
  await shareActions.shareSession();
  assert.equal(status(), "Sharing isn't available here. Try Download image or Copy text.");
});

test("Download saves the image under the day's name and lets go of it a second later", async (t) => {
  const saved = [];
  t.mock.method(HTMLAnchorElement.prototype, "click", function () {
    saved.push([this.download, this.href]);
  });
  t.mock.method(URL, "createObjectURL", () => "blob:card");
  const revoke = t.mock.method(URL, "revokeObjectURL", () => {});
  await shareActions.downloadCard();
  assert.deepEqual(saved, [["unstuck-2026-01-05.png", "blob:card"]]);
  assert.equal(status(), "Image saved.");
  pass(0.9 / 60);
  assert.equal(revoke.mock.callCount(), 0);
  pass(0.2 / 60);
  assert.equal(revoke.mock.callCount(), 1);
});

test("the Share button only shows where the browser has a share sheet", () => {
  initShare();
  assert.equal($("shareBtn").hidden, true);
  browserCan();
  initShare();
  assert.equal($("shareBtn").hidden, false);
});

test("a session that ends with every problem in one set has that set as its topic, once", () => {
  S.state = "idle";
  fillTopic(); // a new session
  S.blocks = [work(at(9, 0), at(9, 10), [problem(1, at(9, 0), at(9, 10), { set: "black-jack" })])];
  S.state = "running";
  fillTopic();
  assert.equal($("shareTopic").value, ""); // not before it ends
  S.state = "done";
  fillTopic();
  assert.equal($("shareTopic").value, "black-jack");
  $("shareTopic").value = "";
  fillTopic();
  assert.equal($("shareTopic").value, ""); // cleared stays cleared
});

test("the set isn't the topic when one was typed, or when there are other sets or problems in none", () => {
  const cases = {
    typed: [[problem(1, at(9, 0), at(9, 10), { set: "black-jack" })], "Card games"],
    "two sets": [
      [problem(1, at(9, 0), at(9, 10), { set: "black-jack" }), problem(2, at(9, 10), at(9, 20), { set: "card-games" })],
      "",
    ],
    "one in none": [[problem(1, at(9, 0), at(9, 10), { set: "black-jack" }), problem(2, at(9, 10), at(9, 20))], ""],
  };
  for (const [name, [list, typed]] of Object.entries(cases)) {
    S.state = "idle";
    fillTopic();
    Object.assign(S, { state: "done", blocks: [work(at(9, 0), at(9, 20), list)] });
    $("shareTopic").value = typed;
    fillTopic();
    assert.equal($("shareTopic").value, typed, name);
  }
});
