import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { freshPage, localStorage } from "./helpers/browser.js";

// happy-dom has no Document Picture-in-Picture, so the window is a stand-in: a page of its own that
// closes like the real one, telling its pagehide listeners
const pip = { calls: [], fail: false, hold: null, windows: [] };
class PipWindow extends EventTarget {
  document = document.implementation.createHTMLDocument("");
  closed = false;
  close() {
    this.closed = true;
    this.dispatchEvent(new Event("pagehide"));
  }
}
window.documentPictureInPicture = {
  async requestWindow(options) {
    pip.calls.push(options);
    if (pip.hold) await pip.hold;
    if (pip.fail) throw new Error("not allowed");
    const w = new PipWindow();
    pip.windows.push(w);
    return w;
  },
};

// The computer's light or dark setting, which the test can change
const system = { matches: false, listeners: [] };
window.matchMedia = () => ({
  get matches() {
    return system.matches;
  },
  addEventListener: (_, fn) => system.listeners.push(fn),
});
const systemTurns = (dark) => {
  system.matches = dark;
  for (const fn of system.listeners) fn();
};

// The mini timer was off on the last visit
localStorage.setItem("unstuck-mini", "off");
const miniModule = await import("../js/mini.js");
const { MINI_SUPPORTED, closeMini, configureMini, openMini, toggleMini } = miniModule;
const { S } = await import("../js/state.js");
const { setPalette, setTheme } = await import("../js/theme.js");

const open = () => miniModule.mini;
const clicks = [];
let changes = 0;
const press = (selector) => document.querySelector(selector).dispatchEvent(new Event("click", { bubbles: true }));
const settle = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
  freshPage();
  closeMini();
  Object.assign(pip, { calls: [], fail: false, hold: null, windows: [] });
  clicks.length = 0;
  changes = 0;
  setTheme("system");
  setPalette("violet");
  systemTurns(false);
});

test("off from the last visit, and nothing happens until something is configured", async () => {
  assert.equal(MINI_SUPPORTED, true);
  assert.equal(miniModule.miniOn, false);
  await openMini();
  assert.equal(pip.calls.length, 0, "off, so it doesn't open");

  // Turned on before the page configured it: opening and closing still work
  toggleMini();
  await settle();
  assert.ok(open());
  open().close();
  assert.equal(open(), null);
});

test("the Mini timer button turns it on, opens the window, and forgets the stored off", async () => {
  configureMini({ onClick: (e) => clicks.push(e), onChange: () => changes++ });
  if (miniModule.miniOn) toggleMini();
  assert.equal(localStorage.getItem("unstuck-mini"), "off");

  toggleMini();
  await settle();
  assert.equal(miniModule.miniOn, true);
  assert.equal(localStorage.getItem("unstuck-mini"), null);
  assert.deepEqual(pip.calls, [{ width: 300, height: 270, preferInitialWindowPlacement: true }]);
  assert.ok(open());
  assert.equal(changes, 1, "the page draws the window once it's open");
});

test("the window gets the mini timer's styles and an empty frame for the page to fill", async () => {
  await openMini();
  const d = open().document;
  assert.equal(d.title, "Unstuck");
  assert.equal(d.querySelector('link[rel="stylesheet"]').href, "http://localhost:5500/css/mini.css");
  for (const id of ["mIcon", "mSession", "mSet", "mStatus", "mCd", "mBar", "mActs"]) {
    assert.ok(d.getElementById(id), id);
  }
  assert.equal(d.getElementById("mIcon").getAttribute("src"), null, "the page has no icon to give it");
});

test("the window shows the page's icon", async () => {
  const icon = document.createElement("link");
  icon.rel = "icon";
  icon.href = "favicon.svg";
  document.head.append(icon);
  try {
    await openMini();
    assert.equal(open().document.getElementById("mIcon").src, "http://localhost:5500/favicon.svg");
  } finally {
    icon.remove();
  }
});

test("clicks in the window go to the page's handler", async () => {
  await openMini();
  const button = open().document.createElement("button");
  open().document.body.append(button);
  button.dispatchEvent(new Event("click", { bubbles: true }));
  assert.equal(clicks.length, 1);
  assert.equal(clicks[0].target, button);
});

test("opens only one window, even when asked again while it's opening", async () => {
  let letGo;
  pip.hold = new Promise((resolve) => {
    letGo = resolve;
  });
  const first = openMini();
  const second = openMini();
  letGo();
  await Promise.all([first, second]);
  await openMini();
  assert.equal(pip.calls.length, 1);
  assert.equal(pip.windows.length, 1);
});

test("a window the browser won't open leaves it closed but still on", async () => {
  pip.fail = true;
  await openMini();
  assert.equal(open(), null);
  assert.equal(miniModule.miniOn, true);
  assert.equal(changes, 0);

  pip.fail = false;
  await openMini();
  assert.ok(open(), "it can be opened again afterwards");
});

test("closing the window, from the page or its own close button, leaves it on", async () => {
  await openMini();
  const w = open();
  closeMini();
  assert.equal(w.closed, true);
  assert.equal(open(), null);
  assert.equal(miniModule.miniOn, true);

  await openMini();
  changes = 0;
  open().close(); // the window's own close button
  assert.equal(open(), null);
  assert.equal(changes, 1, "the page redraws without it");
  assert.equal(miniModule.miniOn, true);
});

test("the Mini timer button turns it off, closes the window and remembers", async () => {
  await openMini();
  const w = open();
  toggleMini();
  assert.equal(miniModule.miniOn, false);
  assert.equal(w.closed, true);
  assert.equal(localStorage.getItem("unstuck-mini"), "off");
  toggleMini();
  await settle();
});

test("an on or off that can't be stored still applies", async (t) => {
  t.mock.method(Storage.prototype, "setItem", () => {
    throw new Error("full");
  });
  t.mock.method(Storage.prototype, "removeItem", () => {
    throw new Error("blocked");
  });
  toggleMini();
  assert.equal(miniModule.miniOn, false);
  toggleMini();
  await settle();
  assert.equal(miniModule.miniOn, true);
  assert.ok(open());
});

test("the window follows the page's theme and colour", async () => {
  setTheme("dark");
  setPalette("teal");
  await openMini();
  const html = open().document.documentElement;
  assert.equal(html.dataset.theme, "dark");
  assert.equal(html.dataset.palette, "teal");

  setTheme("light");
  setPalette("violet");
  assert.equal(html.dataset.theme, "light");
  assert.equal(html.dataset.palette, undefined, "Violet is the default");
});

test("for System, the page tells the window which theme it is showing", async () => {
  systemTurns(true);
  await openMini();
  const html = open().document.documentElement;
  assert.equal(html.dataset.theme, "dark");
  systemTurns(false);
  assert.equal(html.dataset.theme, "light");
});

test("a change of theme with no window open does nothing", () => {
  setTheme("dark");
  systemTurns(true);
  assert.equal(open(), null);
});

test("closed during a session, it comes back on the next click or key on the page", async () => {
  S.state = "running";
  press("body");
  await settle();
  assert.ok(open(), "after a click");

  closeMini();
  document.body.dispatchEvent(new Event("keyup", { bubbles: true }));
  await settle();
  assert.ok(open(), "after a key");
});

test("it doesn't come back outside a session, when it's off, or from its own buttons", async () => {
  for (const state of ["idle", "done"]) {
    S.state = state;
    press("body");
    await settle();
    assert.equal(open(), null, state);
  }

  S.state = "rest";
  for (const action of ["toggleMini", "endSession"]) {
    const button = document.createElement("button");
    button.dataset.action = action;
    document.body.append(button);
    button.dispatchEvent(new Event("click", { bubbles: true }));
  }
  await settle();
  assert.equal(pip.calls.length, 0, "the Mini timer and End session buttons manage it themselves");

  toggleMini();
  press("body");
  await settle();
  assert.equal(pip.calls.length, 0, "it's off");
  toggleMini();
  await settle();
});
