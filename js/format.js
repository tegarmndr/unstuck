export const $ = (id) => document.getElementById(id);

const pad = (n) => String(n).padStart(2, "0");

/** 600000 → "10:00" (rounds up, so a round never shows 00:00 while time is left) */
export function mmss(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

/** 3723000 → "01:02:03" */
export function hms(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
}

/** timestamp → "14:05" */
export function hm(ts) {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone; // always set, since ES2017

/** → "UTC+07:00" */
export function tzOffset() {
  const m = -new Date().getTimezoneOffset();
  const a = Math.abs(m);
  return `UTC${m >= 0 ? "+" : "-"}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
