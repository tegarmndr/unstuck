import assert from "node:assert/strict";
import { test } from "node:test";
import { clamp01, hm, hms, mmss, tzOffset } from "../js/format.js";

test("the countdown rounds up, so 00:00 only shows when time is up", () => {
  assert.deepEqual([600000, 599001, 1, 0, -5000].map(mmss), ["10:00", "10:00", "00:01", "00:00", "00:00"]);
});

test("durations round down and go past an hour", () => {
  assert.deepEqual([3723000, 59999, 0, -1].map(hms), ["01:02:03", "00:00:59", "00:00:00", "00:00:00"]);
});

test("clock times are local, 24-hour and padded", () => {
  const at = (h, m, s = 0) => new Date(2026, 11, 20, h, m, s).getTime();
  assert.deepEqual([at(14, 5), at(0, 0), at(9, 7, 59), at(23, 59)].map(hm), ["14:05", "00:00", "09:07", "23:59"]);
});

test("the time zone offset has a sign, hours and minutes", (t) => {
  // getTimezoneOffset is minutes *behind* UTC, so Jakarta (UTC+7) is -420.
  const cases = [
    [-420, "UTC+07:00"],
    [0, "UTC+00:00"],
    [-330, "UTC+05:30"],
    [-345, "UTC+05:45"],
    [300, "UTC-05:00"],
    [210, "UTC-03:30"],
  ];
  const offset = t.mock.method(Date.prototype, "getTimezoneOffset");
  for (const [minutes, label] of cases) {
    offset.mock.mockImplementation(() => minutes);
    assert.equal(tzOffset(), label);
  }
});

test("clamp01 keeps progress between 0 and 1", () => {
  assert.deepEqual([-0.5, 0, 0.25, 1, 1.5].map(clamp01), [0, 0, 0.25, 1, 1]);
});
