// The mini timer's window, as far as the app uses it. happy-dom has no Document Picture-in-Picture,
// so this stands in for it: import it before the app's modules, as they check for it when they load.

/** Each window asked for, and what the next request does: fail, or wait for `hold`. */
export const pip = { calls: [], fail: false, hold: null, windows: [] };

class PipWindow extends EventTarget {
  document = document.implementation.createHTMLDocument("");
  closed = false;
  /** Like the real window, closing tells its pagehide listeners. */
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

export function freshPip() {
  Object.assign(pip, { calls: [], fail: false, hold: null, windows: [] });
}

// The computer's light or dark setting, which a test can change
const system = { matches: false, listeners: [] };
window.matchMedia = () => ({
  get matches() {
    return system.matches;
  },
  addEventListener: (_, fn) => system.listeners.push(fn),
});

/** The computer switches to dark (true) or light (false). */
export function systemTurns(dark) {
  system.matches = dark;
  for (const fn of system.listeners) fn();
}

/** Lets an opening window finish opening. */
export const settle = () => new Promise((resolve) => setImmediate(resolve));
