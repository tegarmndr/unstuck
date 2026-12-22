import assert from "node:assert/strict";
import { before, describe, test } from "node:test";
import "./helpers/browser.js";
import "./helpers/canvas.js";

const { exampleBlocks, initShowcase, renderShowcase } = await import("../js/showcase.js");
const { CARD_FORMATS } = await import("../js/cards.js");
const { setPalette } = await import("../js/theme.js");
const { statsFor } = await import("../js/share.js");

test("the example session adds up", () => {
  const s = statsFor(exampleBlocks(), "Exam prep");
  assert.deepEqual([s.done, s.solved, s.withSolution], [5, 4, 1]);
  assert.equal(s.work, 73 * 60000);
  assert.deepEqual(
    s.problems.map((p) => p.time),
    ["7m", "18m", "30m", "6m", "9m"],
  );
  assert.deepEqual(
    s.blocks.map((b) => b.time),
    ["57m", "8m", "16m"],
  );
  assert.equal(s.topic, "Exam prep");
});

describe("the example images", () => {
  const urls = { made: [], revoked: [] };
  const images = () => CARD_FORMATS.map((f) => document.querySelector(`[data-example="${f}"]`).src);
  /** Lets the images finish drawing. */
  const drawnAll = async () => {
    for (let i = 0; i < 200 && urls.made.length % CARD_FORMATS.length; i++) await new Promise(setImmediate);
    for (let i = 0; i < 20; i++) await new Promise(setImmediate);
  };

  before(() => {
    let n = 0;
    URL.createObjectURL = () => {
      urls.made.push(`blob:example-${++n}`);
      return urls.made.at(-1);
    };
    URL.revokeObjectURL = (url) => urls.revoked.push(url);
    initShowcase();
  });

  test("are drawn when the popup opens, and drawn again when the colours change", async () => {
    renderShowcase(true);
    await drawnAll();
    const first = images();
    assert.deepEqual(first, urls.made.slice(0, 3));

    setPalette("rose");
    await drawnAll();
    assert.deepEqual(images(), urls.made.slice(3, 6));
    assert.deepEqual(urls.revoked, first, "the images they replace are let go");
  });

  test("only the last of several quick changes is drawn to the end", async () => {
    const before = urls.made.length;
    setPalette("peach");
    setPalette("violet"); // before the first change has drawn anything
    await drawnAll();
    assert.equal(urls.made.length - before, CARD_FORMATS.length, "the first stops before it puts up an image");
    assert.deepEqual(images(), urls.made.slice(-3));
    renderShowcase(false);
  });
});
