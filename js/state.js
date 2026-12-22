import { EXTRA_MIN } from "./config.js";
import { t } from "./i18n.js";

/**
 * The session. `state` is one of: idle | ready | running | timesup | solution | rest | done.
 * solution = the user gave up before the rounds ran out and is reading the solution.
 * done = the session has ended and its summary is showing, until the user presses Done.
 * A session is a list of work and rest blocks; work blocks list the problems worked on in them.
 * You can only rest or end the session between problems, so a problem never spans two blocks.
 * `set` is the set the next problem goes in, like a chapter or one exercise with several parts; ""
 * for none. It stays until it's changed, across rests too.
 */
export const S = {
  state: "idle",
  blocks: [],
  problemNo: 0,
  set: "",
  round: 0,
  ext: 0, // times "+5 min" was used in the current round
  endAt: 0,
  roundTotal: 0,
  timer: null,
};

/** Which panels and popups are open. */
export const ui = {
  settingsOpen: false,
  logOpen: false,
  helpOpen: false,
  howtoOpen: false,
  showcaseOpen: false,
  inviteOpen: false,
  askGiveUp: false, // asking whether to stop and see the solution; the round keeps running
  restored: null, // { timeAway } after a session was put back, until the first click or key press
};

/** away: time the page was closed for long, which doesn't count (see session.js). */
export const workBlock = (start) => ({ type: "work", start, end: null, away: 0, problems: [], extraMin: 0 });
export const restBlock = (start) => ({ type: "rest", start, end: null });

/**
 * n counts every problem in the session and doesn't change; end is null while it's being worked on;
 * round is the last one reached; name is "" until it's given one; set is "" when it's in none.
 */
export const newProblem = (n, start, set = "") => ({
  n,
  name: "",
  set,
  start,
  end: null,
  away: 0,
  round: 1,
  solved: false,
});

export const openBlock = () => S.blocks[S.blocks.length - 1];
export const openProblem = () => openBlock().problems.at(-1);

/** How long a block or a problem took, so far if it's still open. */
export const elapsed = (x, now) => (x.end ?? now) - x.start - (x.away ?? 0);

/** How long the problem being worked on has taken so far, all its rounds and extra time included; null between problems. */
export const problemTime = (now) =>
  ["running", "timesup", "solution"].includes(S.state) ? elapsed(openProblem(), now) : null;

export const sumBlocks = (type, now) =>
  S.blocks.filter((b) => b.type === type).reduce((sum, b) => sum + elapsed(b, now), 0);

export const allProblems = (blocks = S.blocks) => blocks.flatMap((b) => b.problems ?? []);
export const findProblem = (n) => allProblems().find((p) => p.n === n);

/** Sessions stored before sets existed have problems without one. */
export const setOf = (p) => p.set ?? "";

/**
 * The number a problem is shown with: problems are numbered from 1 in each set, so the first problem
 * of a new set isn't "Problem 7". Without sets, that's every problem in the session.
 */
export const numberOf = (p, blocks = S.blocks) =>
  allProblems(blocks).filter((q) => setOf(q) === setOf(p) && q.n <= p.n).length;

/** The set for the next problem, and for the open one too: it may have been started before the set was typed. */
export function setCurrentSet(name) {
  S.set = name;
  const p = ["running", "timesup", "solution"].includes(S.state) ? openProblem() : null;
  if (p) p.set = name;
}

/** Renames the set of these problems; if the latest problem is one of them, the next ones follow. */
export function renameSet(ns, name) {
  const latest = allProblems().at(-1);
  if (latest && ns.includes(latest.n) && setOf(latest) === S.set) S.set = name;
  for (const p of allProblems()) if (ns.includes(p.n)) p.set = name;
}

/** Problems finished in a block, solved or with the solution. Rest blocks have none. */
export const doneIn = (block) => (block.problems ?? []).filter((p) => p.end !== null).length;
export const solvedIn = (block) => (block.problems ?? []).filter((p) => p.solved).length;

export const solvedTotal = () => S.blocks.reduce((sum, b) => sum + solvedIn(b), 0);
export const doneTotal = () => S.blocks.reduce((sum, b) => sum + doneIn(b), 0);

/** " · +5 min" / " · +5 ×3" for the current round, or "" */
export const extLabel = () => t("ext", { count: S.ext, min: EXTRA_MIN });

/** "3 problems · 2 solved", plus " · 1 with solution" where there's room */
export const tally = (done, solved, withSolution) => t("tally", { done, solved, withSolution });
