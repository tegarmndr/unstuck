import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { audio, freshPage, localStorage, MIN, pass, START, storage } from "./helpers/browser.js";
import "./helpers/canvas.js";
import { freshPip, pip, settle } from "./helpers/pip.js";

// main.js is the page itself: it finds its elements and starts once, as it loads. So the markup stays
// for the whole file, and each test starts from a new session on it.
const page = () => freshPage(START, { markup: false });

// Coming back to a round that was running, on a first visit (the guide hasn't been closed yet)
page();
localStorage.setItem(
  "unstuck-session",
  JSON.stringify({
    version: 1,
    seenAt: START - 10000,
    state: "running",
    blocks: [
      {
        type: "work",
        start: START - 4 * MIN,
        end: null,
        away: 0,
        extraMin: 0,
        problems: [{ n: 1, name: "", set: "", start: START - 4 * MIN, end: null, away: 0, round: 1, solved: false }],
      },
    ],
    problemNo: 1,
    set: "",
    round: 1,
    ext: 0,
    endAt: START + 11 * MIN,
    roundTotal: 15 * MIN,
  }),
);
await import("../js/main.js");
const { S, ui } = await import("../js/state.js");
const { setLanguage } = await import("../js/i18n.js");
const { actions } = await import("../js/timer.js");
const { closeMini } = await import("../js/mini.js");
const { render } = await import("../js/render.js");

const $ = (id) => document.getElementById(id);
const click = (el, target = el) => {
  el.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  target.dispatchEvent(new Event("click", { bubbles: true }));
};
const type = (input, value) => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};
const key = (el, k, more = {}) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, ...more }));
const stored = () => JSON.parse(localStorage.getItem("unstuck-session"));
const leaving = () => {
  const e = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
};

describe("loading the page", () => {
  test("puts the session back, says to click so the alarm can ring, and opens the guide on a first visit", () => {
    assert.equal(S.state, "running");
    assert.equal(document.body.dataset.state, "running");
    assert.deepEqual(ui.restored, { timeAway: false });
    assert.equal($("guide").textContent, "Your round is still running. Click or tap the page so the alarm can ring.");
    assert.equal(ui.helpOpen, true);
    assert.equal($("help").open, true);
    assert.equal(stored().state, "running", "this tab keeps the session");
    assert.equal(audio.tones.length, 0, "no sound until the page is used");
  });

  test("a key that isn't the user's doing doesn't count as using the page", () => {
    Object.defineProperty(navigator, "userActivation", { value: { isActive: false }, configurable: true });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    assert.ok(ui.restored);
    delete navigator.userActivation;
  });

  test("the first click lets the alarm ring and the guide says what to do again", () => {
    window.dispatchEvent(new Event("pointerup"));
    assert.equal(ui.restored, null);
    assert.ok(audio.tones.length > 0, "the alarm is set for the end of the round");
    assert.notEqual(
      $("guide").textContent,
      "Your round is still running. Click or tap the page so the alarm can ring.",
    );
    const tones = audio.tones.length;
    window.dispatchEvent(new Event("pointerup"));
    assert.equal(audio.tones.length, tones, "only the first one");
  });
});

describe("using the page", () => {
  beforeEach(() => {
    page();
    localStorage.clear();
    closeMini();
    freshPip();
    pip.fail = true;
    render();
  });

  test("a button does what it says, then the page is drawn and the session kept", () => {
    click(document.querySelector('[data-action="startSession"]'));
    assert.equal(S.state, "ready");
    assert.ok(document.querySelector('#actions [data-action="startProblem"]'));
    assert.equal(stored().state, "ready");
  });

  test("a click on anything else does nothing", () => {
    click(document.body);
    const unknown = document.createElement("button");
    unknown.dataset.action = "nothing";
    document.body.append(unknown);
    click(unknown);
    unknown.remove();
    assert.equal(S.state, "idle");
    assert.equal(localStorage.getItem("unstuck-session"), null);
  });

  test("the theme, colour, language and image shape buttons", () => {
    click(document.querySelector('[data-theme-choice="dark"]'));
    assert.equal(document.documentElement.dataset.theme, "dark");
    click(document.querySelector('[data-palette-choice="teal"]'));
    assert.equal(document.documentElement.dataset.palette, "teal");
    click(document.querySelector('[data-share-format="timeline"]'));
    assert.equal(document.querySelector('[data-share-format="timeline"]').getAttribute("aria-pressed"), "true");
    click(document.querySelector('[data-lang-choice="id"]'));
    assert.equal(document.documentElement.lang, "id");
    assert.equal(document.querySelector('#actions [data-action="startSession"]').textContent, "Mulai sesi");

    click(document.querySelector('[data-theme-choice="system"]'));
    click(document.querySelector('[data-palette-choice="violet"]'));
    click(document.querySelector('[data-share-format="problems"]'));
    click(document.querySelector('[data-lang-choice="en"]'));
  });

  test("a change of language with Settings open redraws its fields", () => {
    click(document.querySelector('[data-action="toggleSettings"]'));
    const field = $("fields").querySelector("input");
    setLanguage("id");
    assert.notEqual($("fields").querySelector("input"), field, "drawn again, in Indonesian");
    setLanguage("en");
    click(document.querySelector('[data-action="toggleSettings"]'));
  });

  test("buttons in the mini timer work like the page's", async () => {
    pip.fail = false;
    actions.startSession();
    actions.startProblem();
    await settle();
    const mini = pip.windows[0].document;
    assert.ok(mini.querySelector('[data-action="solved"]'), "drawn once it opened");
    click(mini.querySelector('[data-action="solved"]'));
    assert.equal(S.state, "ready");
    assert.ok(mini.querySelector('[data-action="startProblem"]'));
    assert.equal(stored().state, "ready");
  });

  test("time's up draws the page and keeps the session", () => {
    actions.startSession();
    actions.startProblem();
    pass(15);
    assert.ok(document.querySelector('#actions [data-action="nextRound"]'));
    assert.equal(stored().state, "timesup");
  });

  test("round lengths: drawn as they're typed, and a bad one is put back when the field is left", () => {
    click(document.querySelector('[data-action="toggleSettings"]'));
    const first = $("r1");
    type(first, "20");
    assert.equal($("countdown").textContent, "20:00");
    type(first, "0");
    assert.equal(first.getAttribute("aria-invalid"), "true");
    first.dispatchEvent(new Event("change", { bubbles: true }));
    assert.equal(first.value, "20");
    assert.equal(first.getAttribute("aria-invalid"), "false");

    // Something else in the panel isn't a round field
    $("fields").dispatchEvent(new Event("input", { bubbles: true }));
    $("fields").dispatchEvent(new Event("change", { bubbles: true }));

    click(document.querySelector('[data-action="resetRounds"]'));
    click(document.querySelector('[data-action="toggleSettings"]'));
    assert.equal($("countdown").textContent, "15:00");
  });

  test("the set field: kept as it's typed, and Enter finishes", () => {
    actions.startSession();
    render();
    const input = $("setInput");
    type(input, "  black-jack ");
    assert.equal(S.set, "black-jack");
    assert.equal(stored().set, "black-jack");

    input.focus();
    key(input, "Enter", { isComposing: true });
    assert.equal(document.activeElement, input, "not while composing a character");
    key(input, "a");
    assert.equal(document.activeElement, input);
    key(input, "Enter");
    assert.notEqual(document.activeElement, input);
  });

  test("naming a problem in the history: kept as it's typed, and Enter finishes", () => {
    actions.startSession();
    actions.startProblem();
    actions.solved();
    ui.logOpen = true;
    render();
    const input = $("rows").querySelector("[data-problem]");
    type(input, " value_of_card ");
    assert.equal(S.blocks[0].problems[0].name, "value_of_card");
    assert.equal(stored().blocks[0].problems[0].name, "value_of_card");

    input.focus();
    key(input, "Enter");
    assert.notEqual(document.activeElement, input);
  });

  test("renaming a set in the history once it's done", () => {
    actions.startSession();
    S.set = "black-jack";
    actions.startProblem();
    actions.solved();
    actions.startProblem();
    actions.solved();
    ui.logOpen = true;
    render();
    const input = $("rows").querySelector("[data-set]");
    type(input, "blackjack");
    assert.equal(S.blocks[0].problems[0].set, "black-jack", "not while it's typed");
    input.dispatchEvent(new Event("change", { bubbles: true }));
    assert.deepEqual(
      S.blocks[0].problems.map((p) => p.set),
      ["blackjack", "blackjack"],
    );
    assert.equal(stored().blocks[0].problems[1].set, "blackjack");
    assert.equal($("rows").querySelector("[data-set]").value, "blackjack");

    const name = $("rows").querySelector("[data-set]");
    name.focus();
    key(name, "Enter");
    assert.notEqual(document.activeElement, name);
  });

  test("typing or Enter elsewhere in the history does nothing", () => {
    actions.startSession();
    actions.startProblem();
    actions.solved();
    ui.logOpen = true;
    render();
    const input = $("rows").querySelector("[data-problem]");
    input.dispatchEvent(new Event("change", { bubbles: true }));
    $("rows").dispatchEvent(new Event("input", { bubbles: true }));
    key($("rows"), "Enter");
    assert.equal(S.blocks[0].problems[0].name, "");
  });

  test("leaving asks first while a round runs, or when the session wasn't kept", () => {
    assert.equal(leaving(), false, "nothing to lose before a session");
    click(document.querySelector('[data-action="startSession"]'));
    assert.equal(leaving(), false, "kept, and no round running");
    click(document.querySelector('[data-action="startProblem"]'));
    assert.equal(leaving(), true, "the alarm can't ring once the page is closed");
    click(document.querySelector('[data-action="solved"]'));
    assert.equal(leaving(), false);

    storage.refuses.add("setItem");
    click(document.querySelector('[data-action="rest"]'));
    assert.equal(leaving(), true, "it couldn't be kept");
  });
});

describe("the popups", () => {
  beforeEach(() => {
    page();
    render();
  });

  for (const [id, open] of [
    ["help", "helpOpen"],
    ["howto", "howtoOpen"],
    ["showcase", "showcaseOpen"],
    ["invite", "inviteOpen"],
  ]) {
    test(`${id}: closes on a click outside it, or Escape`, () => {
      const dialog = $(id);
      ui[open] = true;
      render();
      assert.equal(dialog.open, true);

      // Pressed inside, let go outside, as when selecting text: stays open
      click(dialog.firstElementChild, dialog);
      assert.equal(ui[open], true);
      assert.equal(dialog.open, true);
      // Clicked inside
      click(dialog.firstElementChild);
      assert.equal(dialog.open, true);

      click(dialog);
      assert.equal(ui[open], false);
      assert.equal(dialog.open, false);

      ui[open] = true;
      render();
      dialog.firstElementChild.dispatchEvent(new Event("cancel", { bubbles: true, cancelable: true }));
      assert.equal(dialog.open, true, "a cancel from inside isn't Escape");
      const escapeKey = new Event("cancel", { cancelable: true });
      dialog.dispatchEvent(escapeKey);
      assert.ok(escapeKey.defaultPrevented, "closed by the page, so it draws the rest too");
      assert.equal(ui[open], false);
      assert.equal(dialog.open, false);
    });
  }
});
