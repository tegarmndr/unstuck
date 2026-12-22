import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { audio, freshPage, notifications } from "./helpers/browser.js";

const { notify, requestNotifications, scheduleAlarm, stopAlarm, unlockAudio } = await import("../js/alarm.js");

beforeEach(() => freshPage());

// The page keeps one sound context once it has one, so this has to run first
test("until the browser lets the page make sound, there's no alarm to set or stop", () => {
  audio.fail = true;
  unlockAudio();
  scheduleAlarm(600);
  stopAlarm();
  assert.deepEqual([audio.contexts.length, audio.tones.length], [0, 0]);
});

test("a sound context the browser starts suspended is woken up, also under its older name", () => {
  // Older Safari only has webkitAudioContext
  const { AudioContext } = window;
  delete window.AudioContext;
  window.webkitAudioContext = AudioContext;
  audio.startSuspended = true;
  unlockAudio();
  window.AudioContext = AudioContext;
  delete window.webkitAudioContext;
  assert.equal(audio.contexts.length, 1);
  assert.equal(audio.contexts[0].state, "running");
});

test("the alarm is 15 beeps of three tones, two seconds apart, starting when the round ends", () => {
  unlockAudio();
  scheduleAlarm(600);
  assert.equal(audio.tones.length, 45);
  assert.deepEqual(
    audio.tones.slice(0, 4).map((tone) => [Number(tone.at.toFixed(2)), tone.pitch]),
    [
      [600, 880],
      [600.22, 880],
      [600.44, 1046.5],
      [602, 880],
    ],
  );
  assert.equal(audio.tones.at(-1).at.toFixed(2), "628.44");
});

test("an alarm due now still starts a moment later, so its first beep isn't lost", () => {
  unlockAudio();
  scheduleAlarm(-3);
  assert.equal(audio.tones[0].at, 0.05);
});

test("setting the alarm again replaces the one before, and stopping it silences it", () => {
  unlockAudio();
  scheduleAlarm(600);
  scheduleAlarm(300);
  assert.deepEqual(
    audio.buses.map((bus) => !!bus.disconnected),
    [true, false],
  );
  stopAlarm();
  stopAlarm(); // nothing left to stop
  assert.ok(audio.buses[1].disconnected);
});

test("a bus the browser has already let go of doesn't stop the alarm from being silenced", () => {
  unlockAudio();
  scheduleAlarm(600);
  audio.buses[0].disconnect = () => {
    throw new Error("Already disconnected");
  };
  stopAlarm();
  scheduleAlarm(600);
  assert.equal(audio.buses.length, 2);
});

test("the page asks to show notifications only if the visitor hasn't answered yet", () => {
  for (const answer of ["default", "granted", "denied"]) {
    Notification.permission = answer;
    requestNotifications();
  }
  assert.equal(notifications.asked, 1);
});

test("time's up is a notification only when it's allowed and the page isn't in front", (t) => {
  const focused = t.mock.method(document, "hasFocus", () => true);
  Notification.permission = "denied";
  notify("Round 1 is over");
  Notification.permission = "granted";
  notify("Round 1 is over");
  assert.equal(notifications.shown.length, 0);
  focused.mock.mockImplementation(() => false);
  notify("Round 1 is over");
  const [n] = notifications.shown;
  assert.deepEqual([n.title, n.options.body, n.options.tag], ["Time's up", "Round 1 is over", "unstuck"]);
});

test("clicking the notification brings the page to the front and closes it", (t) => {
  t.mock.method(document, "hasFocus", () => false);
  const focus = t.mock.method(window, "focus", () => {});
  Notification.permission = "granted";
  notify("Round 1 is over");
  const [n] = notifications.shown;
  n.onclick();
  assert.deepEqual([focus.mock.callCount(), n.closed], [1, true]);
});

test("a browser that can't show the notification, or has none, leaves the page alone", (t) => {
  t.mock.method(document, "hasFocus", () => false);
  Notification.permission = "granted";
  notifications.fail = true;
  assert.doesNotThrow(() => notify("Round 1 is over"));
  const { Notification: kept } = window;
  delete window.Notification;
  try {
    assert.doesNotThrow(() => notify("Round 1 is over"));
    assert.doesNotThrow(() => requestNotifications());
  } finally {
    window.Notification = kept;
  }
  assert.equal(notifications.shown.length, 0);
});
