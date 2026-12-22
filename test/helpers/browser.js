// The browser for the tests: happy-dom, with the page's own markup from index.html, and a clock the
// tests move by hand. Import it before anything from js/. Nothing is laid out or drawn, so how the
// page looks, the sound and the mini timer's window still need a look in a real browser.

import { readFileSync } from "node:fs";
import { mock } from "node:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({
  url: "http://localhost:5500/",
  width: 1280,
  height: 800,
  // Stylesheets aren't loaded (nothing here is drawn); without this a <link> to one is reported as an error
  settings: { handleDisabledFileLoadingAsSuccess: true },
});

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

/**
 * Web Audio, as far as the alarm uses it. `tones` lists every beep started, with its time and pitch;
 * `buses` the outputs the alarm connected, each one `disconnected` once it's been silenced. Set
 * `fail` to have the browser refuse to make sound.
 */
export const audio = { fail: false, startSuspended: false, tones: [], buses: [], contexts: [] };

class AudioNode {
  connect(node) {
    if (node instanceof Destination) audio.buses.push(this);
    return node;
  }
  disconnect() {
    this.disconnected = true;
  }
}
class Destination extends AudioNode {}
class Gain extends AudioNode {
  gain = { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} };
}
class Oscillator extends AudioNode {
  frequency = { value: 0 };
  start(at) {
    audio.tones.push({ at, pitch: this.frequency.value });
  }
  stop() {}
}
define(
  globalThis,
  "AudioContext",
  class {
    currentTime = 0;
    destination = new Destination();
    constructor() {
      if (audio.fail) throw new Error("No sound here");
      this.state = audio.startSuspended ? "suspended" : "running";
      audio.contexts.push(this);
    }
    resume() {
      this.state = "running";
    }
    createGain = () => new Gain();
    createOscillator = () => new Oscillator();
  },
);

/** Notifications: `permission` is what the visitor answered, `shown` what the page put up. */
export const notifications = { asked: 0, fail: false, shown: [] };
define(
  globalThis,
  "Notification",
  class {
    static permission = "default";
    static requestPermission() {
      notifications.asked++;
    }
    constructor(title, options) {
      if (notifications.fail) throw new Error("Not allowed here");
      Object.assign(this, { title, options, closed: false });
      notifications.shown.push(this);
    }
    close() {
      this.closed = true;
    }
  },
);

/** The answer to the next prompts; `asked` collects their texts. */
export const prompts = { answer: true, asked: [] };
define(globalThis, "confirm", (text) => {
  prompts.asked.push(text);
  return prompts.answer;
});

export const { localStorage } = globalThis;

/**
 * Storage that refuses, as in private mode or when it's full: add "getItem", "setItem" or
 * "removeItem" to `storage.refuses`, and freshPage() takes them off again. Mocking Storage.prototype
 * doesn't do it: happy-dom binds each method to localStorage the first time it's used, and calls
 * that bound one from then on.
 */
export const storage = { refuses: new Set() };
for (const name of ["getItem", "setItem", "removeItem"]) {
  const real = Storage.prototype[name];
  define(localStorage, name, (...args) => {
    if (storage.refuses.has(name)) throw new DOMException("The storage is full", "QuotaExceededError");
    return real.apply(localStorage, args);
  });
}

/** The element with this id. */
export const $ = (id) => document.getElementById(id);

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

let pages = 0;

/**
 * The clock for a new page. The mocked clock numbers its timers from 1 again each time, so a module
 * still holding a timer from an earlier test would clear one of this test's by clearing its own:
 * timers from an earlier page are ignored here, as a browser would never mix them up.
 */
function freshClock(now) {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now });
  const current = ++pages;
  for (const [set, clear] of [
    ["setTimeout", "clearTimeout"],
    ["setInterval", "clearInterval"],
  ]) {
    const [setTimer, clearTimer] = [globalThis[set], globalThis[clear]];
    globalThis[set] = (...args) => Object.assign(setTimer(...args), { page: current });
    globalThis[clear] = (timer) => timer?.page === current && clearTimer(timer);
  }
}

/**
 * The page as it is right after loading; what's stored stays. With markup: false the markup isn't
 * put back, for the tests of main.js, which finds its elements once, as it loads.
 */
export function freshPage(now = START, { markup = true } = {}) {
  freshClock(now);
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
  if (markup) freshMarkup();
  else document.body.className = "";
  Object.assign(audio, { fail: false, startSuspended: false, tones: [], buses: [] });
  Object.assign(notifications, { asked: 0, fail: false, shown: [] });
  Notification.permission = "default";
  locks.queue = [];
  prompts.answer = true;
  prompts.asked = [];
  storage.refuses.clear();
}

export const isAlarmShowing = () => document.body.classList.contains("alarm");
