import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { freshPage, MIN } from "./helpers/browser.js";
import { drawn, pngSize, textsDrawn } from "./helpers/canvas.js";

const { CARD_FORMATS, drawCard, drawInvite, duration, headline } = await import("../js/cards.js");
const { statsFor } = await import("../js/share.js");
const { setLanguage } = await import("../js/i18n.js");

const START = new Date(2026, 0, 5, 9, 0).getTime();
const at = (min) => START + min * MIN;

/** Problems of `each` minutes from `from`, every other one solved; `set` and `name` are optional. */
const problems = (count, { from = 0, each = 5, set, name = (n) => `Problem ${n}` } = {}) =>
  Array.from({ length: count }, (_, i) => ({
    n: i + 1,
    name: name(i + 1),
    ...(set ? { set } : {}),
    start: at(from + i * each),
    end: at(from + (i + 1) * each),
    away: 0,
    round: 1 + (i % 3),
    solved: i % 2 === 0,
  }));

const work = (from, list) => ({
  type: "work",
  start: at(from),
  end: list.at(-1)?.end ?? at(from + 1),
  away: 0,
  extraMin: 0,
  problems: list,
});

/** What the share images are drawn from, for blocks of a session that has ended. */
const stats = (blocks, topic = "") => statsFor(blocks, topic, blocks.at(-1).end);

const drawnAt = (text) => drawn.texts.find((d) => d.text === text);

beforeEach(() => {
  freshPage();
  setLanguage("en", { remember: false });
  drawn.noLogo = false;
});

test("a session's time reads in hours and minutes, and never as no time at all", () => {
  assert.deepEqual([7500000, 2700000, 1000, 0].map(duration), ["2h 05m", "45m", "1m", "1m"]);
});

test("the headline is about what was done, whatever the result", () => {
  const s = (done, solved) => headline({ done, solved, work: 30 * MIN });
  assert.deepEqual(
    [s(0, 0), s(1, 1), s(3, 3), s(3, 2)],
    [
      "Put in the practice today",
      "Solved it on my own",
      "3 for 3, all solved on my own",
      "Solved 2 of 3 problems on my own",
    ],
  );
});

test("each image is 1080 wide, as tall as its shape, and a PNG", async () => {
  const s = stats([work(0, problems(2))]);
  const sizes = {};
  for (const format of CARD_FORMATS) {
    const png = await drawCard(format, s);
    assert.equal(png.type, "image/png");
    sizes[format] = await pngSize(png);
  }
  assert.deepEqual(sizes, { summary: [1080, 1350], problems: [1080, 1920], timeline: [1080, 1080] });
});

test("the summary has the logo's name, the date, the headline, the time, the counts and the topic", async () => {
  await drawCard("summary", stats([work(0, problems(3))], "Graphs"));
  const texts = textsDrawn();
  assert.ok(texts.join(" ").includes("Solved 2 of 3 problems on my own")); // over two lines
  for (const text of ["Unstuck", "5 Jan 2026", "15m", "of focused practice"]) assert.ok(texts.includes(text), text);
  assert.deepEqual(
    ["Problems", "Solved", "With solution"].map((label) => texts[texts.indexOf(label) - 1]),
    ["3", "2", "1"],
  );
  assert.ok(texts.includes("Topic · Graphs"));
});

test("the logo is drawn in the header, and a logo that doesn't load leaves the name on its own", async () => {
  await drawCard("summary", stats([work(0, problems(1))]));
  assert.deepEqual(
    drawn.images.map(({ src, w, h }) => [src, w, h]),
    [["favicon.svg", 88, 88]],
  );
  drawn.noLogo = true;
  await drawCard("summary", stats([work(0, problems(1))]));
  assert.deepEqual([drawn.images.length, textsDrawn().includes("Unstuck")], [0, true]);
});

test("a session with nothing done has no counts and no topic on its summary", async () => {
  await drawCard("summary", stats([work(0, [])]));
  const texts = textsDrawn();
  assert.ok(texts.join(" ").includes("Put in the practice today"));
  assert.ok(!texts.includes("Problems"));
  assert.ok(!texts.some((text) => text.startsWith("Topic")));
});

test("the footer's tagline is on its own line, with the address under it", async () => {
  await drawCard("summary", stats([work(0, problems(1))]));
  const tagline = drawnAt("A timer for drilling problems without getting stuck.");
  const address = drawnAt("tegarmndr.github.io/unstuck");
  assert.equal(address.x, tagline.x);
  assert.ok(address.y > tagline.y);
});

test("the date and the texts follow the page's language", async () => {
  setLanguage("id", { remember: false });
  await drawCard("summary", stats([work(0, problems(3))]));
  const texts = textsDrawn();
  assert.ok(texts.includes("5 Jan 2026"));
  assert.ok(texts.includes("Soal"));
});

test("the problems image lists each problem with its result and time, on two lines when they fit", async () => {
  await drawCard("problems", stats([work(0, problems(6))], "Graphs"));
  assert.ok(textsDrawn().includes("Topic · Graphs"));
  const name = drawnAt("Problem 1");
  const result = drawnAt("Solved · round 1");
  assert.deepEqual([result.x, result.align], [name.x, "left"]);
  assert.ok(result.y > name.y);
  assert.ok(textsDrawn().includes("Problem 6"));
  assert.ok(!textsDrawn().some((text) => text.startsWith("+")));
});

test("when two lines each don't fit, every problem gets one line before any is left out", async () => {
  await drawCard("problems", stats([work(0, problems(10))]));
  const name = drawnAt("Problem 1");
  const result = drawnAt("Solved · round 1");
  assert.deepEqual([result.y, result.align], [name.y, "right"]);
  assert.ok(textsDrawn().includes("Problem 10"));
});

test("when even one line each doesn't fit, the last line says how many more there are", async () => {
  await drawCard("problems", stats([work(0, problems(20))]));
  const names = textsDrawn().filter((text) => /^Problem \d+$/.test(text));
  assert.equal(textsDrawn().at(-1), `+${20 - names.length} more`);
  assert.deepEqual(
    names,
    names.map((_, i) => `Problem ${i + 1}`),
  );
});

test("a long name is cut with … so it doesn't run into the time", async () => {
  const long = (n) => `Problem ${n}: ${"a rather long description of what it asks ".repeat(3)}`;
  await drawCard("problems", stats([work(0, problems(1, { name: long }))]));
  const name = textsDrawn().find((text) => text.startsWith("Problem 1"));
  assert.ok(name.endsWith("…"));
  assert.ok(name.length < long(1).length);
});

test("with sets, the problems are listed under their set's name, its count and its time", async () => {
  const blocks = [work(0, [...problems(2, { set: "black-jack" }), ...problems(1, { from: 10, set: "card-games" })])];
  await drawCard("problems", stats(blocks));
  const texts = textsDrawn();
  assert.deepEqual(
    texts.filter((text) => /black-jack|card-games|problems? ·/.test(text)),
    ["2 problems · 10m", "black-jack", "1 problem · 5m", "card-games"],
  );
  assert.ok(texts.indexOf("card-games") > texts.lastIndexOf("Problem 2"));
});

test("a set's name isn't left at the bottom without any of its problems under it", async () => {
  // Nine problems fill the image to where the second set's name would just fit, but none of its problems
  const blocks = [
    work(0, [...problems(9, { set: "one" }), ...problems(20, { from: 45, set: "two", name: (n) => `Two ${n}` })]),
  ];
  await drawCard("problems", stats(blocks));
  const texts = textsDrawn();
  assert.ok(texts.includes("Problem 9"));
  assert.ok(!texts.includes("two"));
  assert.equal(texts.at(-1), "+20 more");
});

test("the timeline has a bar and a line for each block, with its time range and count", async () => {
  const blocks = [
    work(0, problems(2)),
    { type: "rest", start: at(10), end: at(20) },
    work(20, problems(1, { from: 20, set: "black-jack" })),
  ];
  await drawCard("timeline", stats(blocks, "Graphs"));
  const texts = textsDrawn();
  for (const text of ["Work 1", "Rest 1", "Work 2", "10m", "Topic · Graphs"]) assert.ok(texts.includes(text), text);
  assert.ok(texts.includes("09:00 – 09:10 · 2 problems"));
  assert.ok(texts.includes("09:20 – 09:25 · 1 problem · black-jack"));
});

test("a timeline of blocks with no time in them still draws, with an empty bar", async () => {
  const now = at(0);
  const blocks = [{ type: "work", start: now, end: now, away: 0, extraMin: 0, problems: [] }];
  const blob = await drawCard("timeline", statsFor(blocks, "", now));
  assert.deepEqual(await pngSize(blob), [1080, 1080]);
});

test("a timeline too long for the image says how many blocks are left out, and cuts long notes", async () => {
  const blocks = [];
  for (let i = 0; i < 12; i++) {
    const from = i * 20;
    blocks.push(work(from, problems(1, { from, set: `a set with a long name, number ${i + 1}` })), {
      type: "rest",
      start: at(from + 5),
      end: at(from + 20),
    });
  }
  await drawCard("timeline", stats(blocks));
  const texts = textsDrawn();
  const lines = texts.filter((text) => /^(Work|Rest) \d+$/.test(text));
  assert.equal(texts.at(-1), `+${24 - lines.length} more`);
  assert.ok(texts.some((text) => text.startsWith("09:00 – 09:05 · 1 problem · a set") && text.endsWith("…")));
});

test("the invite is a story with the pitch, the timer, and where to try it", async () => {
  const png = await drawInvite();
  assert.deepEqual(await pngSize(png), [1080, 1920]);
  const texts = textsDrawn();
  for (const text of [
    "Goal: 10 problems.",
    "still on number 1.",
    "11:15",
    "Round 1",
    "Try it free. No sign-up.",
    "tegarmndr.github.io/unstuck",
  ]) {
    assert.ok(texts.includes(text), text);
  }
});
