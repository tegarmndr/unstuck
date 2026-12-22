import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { freshPage } from "./helpers/browser.js";

const { initHowto, renderHowto } = await import("../js/howto.js");
const { setLanguage } = await import("../js/i18n.js");

const $ = (id) => document.getElementById(id);
const buttonNames = () => [...$("howtoBody").querySelectorAll("tbody th")].map((th) => th.textContent);

beforeEach(() => {
  freshPage();
  setLanguage("en", { remember: false });
});

test("How to use names the buttons as they are in the app", () => {
  initHowto();
  assert.deepEqual(buttonNames(), [
    "Go to round 2",
    "Think 5 more min",
    "Solved",
    "See the solution",
    "Finish problem",
    "Start timer",
    "Rest",
    "End session",
  ]);
  assert.equal($("howtoBody").querySelectorAll("details").length, 6);
});

test("its numbers are the app's", () => {
  initHowto();
  const text = $("howtoBody").textContent;
  assert.match(text, /40/, "the longest name");
  assert.match(text, /180/, "the longest round");
  assert.doesNotMatch(text, /\{\w+\}/, "every placeholder filled");
});

test("it follows a change of language", () => {
  initHowto();
  setLanguage("id", { remember: false });
  assert.equal(buttonNames()[0], "Lanjut ke ronde 2");
});

test("it opens and closes, and asking twice does nothing more", () => {
  renderHowto(true);
  renderHowto(true);
  assert.equal($("howto").open, true);
  renderHowto(false);
  renderHowto(false);
  assert.equal($("howto").open, false);
});
