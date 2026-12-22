// Share a session as an image card or as text. Everything is drawn in the browser; nothing is uploaded.

import { CARD_FORMATS, drawCard, duration } from "./cards.js";
import { APP_URL } from "./config.js";
import { $, hm } from "./format.js";
import { t } from "./i18n.js";
import { doneIn, elapsed, numberOf, S, setOf, solvedIn } from "./state.js";

let format = CARD_FORMATS[0];

/** Picks the image's shape, and with it what the image and the text say. */
export function setShareFormat(next) {
  format = CARD_FORMATS.includes(next) ? next : CARD_FORMATS[0];
  document
    .querySelectorAll("[data-share-format]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.shareFormat === format)));
  const note = $("shareFormatNote");
  note.dataset.i18n = `share.${format}Note`;
  note.textContent = t(note.dataset.i18n);
}

const sessionStats = () => statsFor(S.blocks, $("shareTopic").value.trim().slice(0, 40));

let topicFilled = false;

/**
 * When the session ends with all its problems in one set, its name is the topic, unless one was typed.
 * Only once a session, so the topic can still be cleared.
 */
export function fillTopic() {
  if (S.state === "idle") topicFilled = false;
  if (S.state !== "done" || topicFilled) return;
  topicFilled = true;
  const { sets } = statsFor(S.blocks);
  if (sets.length === 1 && !sets[0].other && !$("shareTopic").value.trim()) $("shareTopic").value = sets[0].name;
}

/** What the image and the text say about a session's blocks. */
export function statsFor(blocks, topic = "", now = Date.now()) {
  const sum = (count) => blocks.reduce((total, b) => total + count(b), 0);
  const done = sum(doneIn);
  const solved = sum(solvedIn);
  return {
    date: blocks[0]?.start ?? now,
    work: sum((b) => (b.type === "work" ? elapsed(b, now) : 0)),
    done,
    solved,
    withSolution: done - solved,
    topic,
    problems: finishedProblems(blocks),
    sets: setList(blocks),
    blocks: blockList(blocks, now),
  };
}

/** Like the counts, without the problem being worked on now. */
const finished = (problems) => problems.filter((p) => p.end !== null);

const finishedProblems = (blocks) =>
  finished(blocks.flatMap((b) => b.problems ?? [])).map((p) => ({
    name: p.name || t("log.problem", { n: numberOf(p, blocks) }),
    set: setOf(p),
    solved: p.solved,
    result: t(p.solved ? "log.solvedInRound" : "log.usedSolution", { round: p.round }),
    time: duration(elapsed(p)),
  }));

/**
 * The finished problems by set, in the order the sets were started, or [] if none has a set. A set
 * worked on before and after a rest is one set here. Problems in none come under "Other problems".
 */
function setList(blocks) {
  const problems = finishedProblems(blocks);
  if (!problems.some((p) => p.set)) return [];
  const sets = new Map();
  finished(blocks.flatMap((b) => b.problems ?? [])).forEach((p, i) => {
    const set = sets.get(setOf(p)) ?? {
      name: setOf(p) || t("share.otherProblems"),
      other: !setOf(p),
      ms: 0,
      problems: [],
    };
    set.ms += elapsed(p);
    set.problems.push(problems[i]);
    sets.set(setOf(p), set);
  });
  // "Other problems" last, whenever they were worked on
  return [...sets.values()]
    .sort((a, b) => a.other - b.other)
    .map(({ ms, ...set }) => ({
      ...set,
      time: duration(ms),
      note: t("share.problemCount", { done: set.problems.length }),
    }));
}

/** The sets the problems finished in a block are in, as "black-jack, card-games", or "". */
const setsIn = (block) =>
  [
    ...new Set(
      finished(block.problems ?? [])
        .map(setOf)
        .filter(Boolean),
    ),
  ].join(", ");

/** Numbered as in the history. A block of a few seconds with nothing done in it is left out. */
function blockList(blocks, now) {
  const count = { work: 0, rest: 0 };
  return blocks
    .map((b) => {
      const ms = elapsed(b, now);
      const done = doneIn(b);
      const range = `${hm(b.start)} – ${hm(b.end ?? now)}`;
      const sets = setsIn(b);
      return {
        rest: b.type === "rest",
        label: t(`log.${b.type}`, { n: ++count[b.type] }),
        // The set names last: if the line is too long for the image, they're what gets cut
        note: done ? [range, t("share.problemCount", { done }), sets].filter(Boolean).join(" · ") : range,
        ms,
        time: duration(ms),
        keep: done > 0 || ms >= 30000,
      };
    })
    .filter((b, _i, all) => b.keep || all.length === 1);
}

const shareText = (s) =>
  `${t("share.text", { topic: s.topic, duration: duration(s.work), done: s.done, solved: s.solved })}\n${APP_URL}`;

const problemLine = (p) => `• ${p.name}: ${p.time} (${p.result})`;

/** The text on its own, with the same details as the image would have. */
function fullText(s) {
  const lines = {
    summary: [],
    problems: s.sets.length
      ? [
          ...s.sets.flatMap((set) => ["", `${set.name} (${set.note}, ${set.time})`, ...set.problems.map(problemLine)]),
          "",
        ]
      : s.problems.map(problemLine),
    timeline: s.blocks.map((b) => `• ${b.label}: ${b.time} (${b.note})`),
  }[format];
  if (!lines.length) return shareText(s);
  const [first, address] = shareText(s).split("\n");
  return [first, ...lines, address].join("\n");
}

const fileName = (s) =>
  `unstuck-${new Date(s.date).toISOString().slice(0, 10)}${format === "summary" ? "" : `-${format}`}.png`;

let statusTimer = null;
function status(text) {
  $("shareStatus").textContent = text;
  clearTimeout(statusTimer);
  if (text) statusTimer = setTimeout(() => ($("shareStatus").textContent = ""), 4000);
}

/** Keyed by the buttons' data-action, next to the timer's own actions. */
export const shareActions = {
  async shareSession() {
    const s = sessionStats();
    try {
      const file = new File([await drawCard(format, s)], fileName(s), { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: shareText(s) });
      else await navigator.share({ text: fullText(s) });
    } catch (e) {
      if (e.name !== "AbortError") status(t("share.shareFailed"));
    }
  },
  async downloadCard() {
    const s = sessionStats();
    const url = URL.createObjectURL(await drawCard(format, s));
    Object.assign(document.createElement("a"), { href: url, download: fileName(s) }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status(t("share.saved"));
  },
  async copyShareText() {
    try {
      await navigator.clipboard.writeText(fullText(sessionStats()));
      status(t("share.copied"));
    } catch {
      status(t("share.copyFailed"));
    }
  },
};

/** The Share button only appears where the browser has a share sheet. */
export function initShare() {
  $("shareBtn").hidden = !("share" in navigator);
}
