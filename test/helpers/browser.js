// The browser for the tests: happy-dom, with the page's own markup from index.html, and a clock the
// tests move by hand. Import it before anything from js/. Nothing is laid out or drawn, so how the
// page looks, the sound and the mini timer's window still need a look in a real browser.

import { readFileSync } from "node:fs";
import { mock } from "node:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost:5500/", width: 1280, height: 800 });

// The body of index.html without its scripts: the tests load the modules themselves
const page = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const body = page
  .slice(page.indexOf(">", page.indexOf("<body")) + 1, page.indexOf("</body>"))
  .replace(/<script\b[\s\S]*?<\/script>/g, "");

/** Web Locks, as far as the app uses them: whoever asks waits until the one before has let go. */
export const locks = {
  queue: [],
  request(_name, held) {
    this.queue.push(held);
    if (this.queue.length === 1) held();
    return new Promise(() => {});
  },
  /** The tab holding the lock goes away. */
  release() {
    this.queue.shift();
    this.queue[0]?.();
  },
};

const define = (target, name, value) =>
  Object.defineProperty(target, name, { value, configurable: true, writable: true });
define(navigator, "languages", ["en"]);
define(navigator, "locks", locks);

/** The answer to the next prompts; `asked` collects their texts. */
export const prompts = { answer: true, asked: [] };
define(globalThis, "confirm", (text) => {
  prompts.asked.push(text);
  return prompts.answer;
});

export const { localStorage } = globalThis;

export const MIN = 60000;
export const START = new Date("2026-01-05T09:00:00Z").getTime();

/** Runs the clock forward by this many minutes, timers included. */
export const pass = (minutes) => mock.timers.tick(minutes * MIN);

/** Puts back the page's markup as it is in index.html. */
export function freshMarkup() {
  document.body.innerHTML = body;
  document.body.className = "";
  document.body.dataset.state = "idle";
}
freshMarkup();

const { S, ui } = await import("../../js/state.js");

/** The page as it is right after loading; what's stored stays. */
export function freshPage(now = START) {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now });
  Object.assign(S, {
    state: "idle",
    blocks: [],
    problemNo: 0,
    set: "",
    round: 0,
    ext: 0,
    endAt: 0,
    roundTotal: 0,
    timer: null,
  });
  Object.assign(ui, {
    settingsOpen: false,
    logOpen: false,
    helpOpen: false,
    howtoOpen: false,
    showcaseOpen: false,
    inviteOpen: false,
    askGiveUp: false,
    restored: null,
  });
  freshMarkup();
  locks.queue = [];
  prompts.answer = true;
  prompts.asked = [];
}

export const isAlarmShowing = () => document.body.classList.contains("alarm");
