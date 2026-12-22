// Keeps the running session in localStorage, so it's still there after a refresh, a closed tab or a
// crash. Only one tab at a time keeps it: the one holding a Web Lock, which the browser lets go of by
// itself when that tab goes away, however it goes.

import { PROBLEM_NAME_MAX, STORAGE_KEYS } from "./config.js";
import { S } from "./state.js";
import { resumeTimer } from "./timer.js";

const KEY = STORAGE_KEYS.session;
const VERSION = 1; // of the stored shape; a session stored in another one is ignored
const SAVE_EVERY = 5000; // how closely we know when the page was last open
const AWAY_LIMIT = 30 * 60000;
const SESSION_LIMIT = 6 * 60 * 60000; // away longer than this and the page starts over, without the session

const isTime = (v) => Number.isFinite(v) && v >= 0;
const isCount = (v) => Number.isInteger(v) && v >= 0;
const isEnd = (v) => v === null || isTime(v);
const isRound = (v) => v === 1 || v === 2 || v === 3;
const isName = (v) => typeof v === "string" && v.length <= PROBLEM_NAME_MAX;
const isOptionalName = (v) => v === undefined || isName(v); // sessions stored before sets existed have none

const validProblem = (p) =>
  isCount(p.n) &&
  isName(p.name) &&
  isOptionalName(p.set) &&
  isTime(p.start) &&
  isEnd(p.end) &&
  isTime(p.away) &&
  isRound(p.round) &&
  typeof p.solved === "boolean";

const validBlock = (b) =>
  isTime(b.start) &&
  isEnd(b.end) &&
  (b.type === "rest" ||
    (b.type === "work" &&
      isTime(b.away) &&
      isCount(b.extraMin) &&
      Array.isArray(b.problems) &&
      b.problems.every(validProblem)));

/** The state has to fit the blocks too: a round needs a problem that's still open, for example. */
function valid(s) {
  if (s?.version !== VERSION || !isTime(s.seenAt) || !Array.isArray(s.blocks) || !s.blocks.length) return false;
  if (!s.blocks.every(validBlock) || ![s.problemNo, s.round, s.ext].every(isCount) || !isOptionalName(s.set))
    return false;
  const last = s.blocks.at(-1);
  const inProblem = last.type === "work" && last.end === null && last.problems.at(-1)?.end === null;
  switch (s.state) {
    case "ready":
      return last.type === "work" && last.end === null && !inProblem;
    case "running":
    case "timesup":
    case "solution":
      return inProblem && isRound(s.round) && isTime(s.endAt) && s.roundTotal > 0;
    case "rest":
      return last.type === "rest" && last.end === null;
    case "done":
      return last.end !== null;
  }
  return false;
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return valid(s) ? s : null;
  } catch {
    return null;
  }
}

/**
 * A short time away counts, as if the page had stayed open: you may well be working on paper. After
 * a long one, it's taken out of the work time and the round goes on from where it was. Rest always
 * counts: being away is what it's for. Returns whether time was taken out.
 */
function takeOutTimeAway(session, seenAt, now) {
  const { state, endAt, blocks } = session;
  if (state === "rest" || state === "done") return false;
  // With the page closed nothing tells you the round is over, so the limit starts after it
  const from = state === "running" ? Math.max(seenAt, endAt) : seenAt;
  if (now - from <= AWAY_LIMIT) return false;
  const away = now - seenAt;
  const block = blocks.at(-1);
  block.away += away;
  const problem = block.problems.at(-1);
  if (problem?.end === null) problem.away += away;
  if (state === "running") session.endAt += away;
  return true;
}

/**
 * Puts the stored session back, if there is one. `onRestore` is told whether time away was taken out,
 * or, when the page was last open too long ago to go on (another day, most likely), that the session
 * was cleared instead, so a new one starts from the beginning.
 */
function restore(onRestore) {
  const stored = load();
  if (!stored) return;
  const { version, seenAt, ...session } = stored;
  session.set ??= "";
  if (Date.now() - seenAt > SESSION_LIMIT) {
    localStorage.removeItem(KEY);
    onRestore({ expired: true });
    return;
  }
  const timeAway = takeOutTimeAway(session, seenAt, Date.now());
  Object.assign(S, session);
  resumeTimer();
  onRestore({ timeAway });
}

/**
 * What one page knows about keeping the session: whether it's the tab that keeps it, and whether
 * the last save worked. The page gets one when it loads. Tests make a new one for each page they open.
 */
export function sessionKeeper() {
  let keeper = false; // this tab is the one that keeps the session
  let saved = false;

  /** Whether the session would survive closing the page now. */
  const isSaved = () => saved;

  /** Stores the session as it is now, or removes the stored one when there's none. */
  function saveSession() {
    if (!keeper) return;
    try {
      if (S.state === "idle") localStorage.removeItem(KEY);
      else {
        const { timer, ...session } = S;
        localStorage.setItem(KEY, JSON.stringify({ version: VERSION, seenAt: Date.now(), ...session }));
      }
      saved = true;
    } catch {
      saved = false;
    }
  }

  /**
   * Starts keeping the session, and restores the stored one. While another tab keeps it, this one
   * waits for its turn and works without saving.
   */
  function initSession(onRestore) {
    const keep = () => {
      keeper = true;
      if (S.state === "idle") restore(onRestore);
      saveSession();
      setInterval(saveSession, SAVE_EVERY);
      addEventListener("pagehide", saveSession);
      document.addEventListener("visibilitychange", saveSession);
    };
    if (!navigator.locks) return keep();
    navigator.locks
      .request("unstuck-session", () => {
        keep();
        return new Promise(() => {}); // held for as long as the page is open
      })
      .catch(() => keeper || keep()); // locks not allowed here
  }

  return { isSaved, saveSession, initSession };
}

export const { isSaved, saveSession, initSession } = sessionKeeper();
