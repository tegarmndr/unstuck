// The alarm is scheduled on the audio clock when a round starts, so it rings on time
// even when the tab is in the background and its timers are throttled.

import { t } from "./i18n.js";

let ctx = null;
let bus = null;

/** Must be called from a click once, so the browser lets the page play sound. */
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch {
    ctx = null;
  }
}

/** About 30 seconds of beeps (15 × three short tones), starting `delaySec` from now. */
export function scheduleAlarm(delaySec) {
  stopAlarm();
  if (!ctx) return;
  const out = ctx.createGain();
  out.gain.value = 0.6;
  out.connect(ctx.destination);
  const t0 = ctx.currentTime + Math.max(0.05, delaySec);
  for (let i = 0; i < 15; i++) {
    for (let j = 0; j < 3; j++) {
      const t = t0 + i * 2 + j * 0.22;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = j === 2 ? 1046.5 : 880;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(1, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      osc.connect(env).connect(out);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  }
  bus = out;
}

export function stopAlarm() {
  if (!bus) return;
  try {
    bus.disconnect();
  } catch {}
  bus = null;
}

export function requestNotifications() {
  if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
}

/** A "Time's up" notification, only when the page isn't focused. */
export function notify(body) {
  if (!("Notification" in window) || Notification.permission !== "granted" || document.hasFocus()) return;
  try {
    const n = new Notification(t("notify.title"), { body, requireInteraction: true, tag: "unstuck" });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {}
}
