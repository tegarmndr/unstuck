// Just enough of a browser to run the timer and the session store in Node. Import it before
// anything from js/. Nothing is drawn: what's on the page is checked by hand.

import { mock } from "node:test";

class Element extends EventTarget {
  dataset = {};
  classes = new Set();
  classList = {
    add: (c) => this.classes.add(c),
    remove: (c) => this.classes.delete(c),
    contains: (c) => this.classes.has(c),
  };
  setAttribute() {}
  focus() {}
}

const elements = {};
const document = Object.assign(new Element(), {
  documentElement: new Element(),
  body: new Element(),
  getElementById: (id) => (elements[id] ??= new Element()),
  querySelectorAll: () => [],
  hasFocus: () => true,
});

const stored = new Map();
export const localStorage = {
  getItem: (k) => stored.get(k) ?? null,
  setItem: (k, v) => stored.set(k, String(v)),
  removeItem: (k) => stored.delete(k),
  clear: () => stored.clear(),
};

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

const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
define("window", globalThis);
define("document", document);
define("localStorage", localStorage);
define("navigator", { languages: ["en"], locks });
define("addEventListener", () => {});
define("matchMedia", () => ({ matches: false, addEventListener() {} }));
/** The answer to the next prompts; `asked` collects their texts. */
export const prompts = { answer: true, asked: [] };
define("confirm", (text) => {
  prompts.asked.push(text);
  return prompts.answer;
});

export const MIN = 60000;
export const START = new Date("2026-01-05T09:00:00Z").getTime();

/** Runs the clock forward by this many minutes, timers included. */
export const pass = (minutes) => mock.timers.tick(minutes * MIN);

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
  document.body.classes.clear();
  locks.queue = [];
  prompts.answer = true;
  prompts.asked = [];
}

export const isAlarmShowing = () => document.body.classList.contains("alarm");
