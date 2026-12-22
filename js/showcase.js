// "What you get", a popup: the real share images, the history and the mini timer of an example session,
// in the visitor's language and colours.

import { CARD_FORMATS, drawCard } from "./cards.js";
import { $, hm, hms } from "./format.js";
import { onLanguageChange, t } from "./i18n.js";
import { statsFor } from "./share.js";
import { doneIn, elapsed, newProblem, restBlock, solvedIn, tally, workBlock } from "./state.js";
import { onAppearanceChange } from "./theme.js";

const MIN = 60000;

/** A finished session from 16:00 today: five problems, with a rest in between. */
export function exampleBlocks() {
  const at = (min) => new Date().setHours(16, min, 0, 0);
  const problem = (n, from, to, round, solved = true) => ({
    ...newProblem(n, at(from)),
    end: at(to),
    name: t(`example.problem${n}`),
    round,
    solved,
  });
  return [
    {
      ...workBlock(at(0)),
      end: at(57),
      problems: [problem(1, 1, 8, 1), problem(2, 8, 26, 2), problem(3, 26, 56, 3, false)],
    },
    { ...restBlock(at(57)), end: at(65) },
    { ...workBlock(at(65)), end: at(81), problems: [problem(4, 65, 71, 1), problem(5, 71, 80, 1)] },
  ];
}

const total = (blocks, type) => hms(blocks.filter((b) => b.type === type).reduce((sum, b) => sum + elapsed(b), 0));

/** Looks like the history in render.js, without its fields and buttons. */
function historyHtml(blocks) {
  const { done, solved, withSolution } = statsFor(blocks);
  const stat = (key, value, kind = "") =>
    `<div class="stat ${kind}"><span>${t(key)}</span><span class="mono">${value}</span></div>`;
  const count = { work: 0, rest: 0 };
  const rows = blocks.map((b) => {
    const problems = (b.problems ?? []).map(
      (p) => `<li><span>${p.name}</span>
        <span class="muted">${t(p.solved ? "log.solvedInRound" : "log.usedSolution", { round: p.round })}</span>
        <span class="mono">${hms(elapsed(p))}</span></li>`,
    );
    return `<div class="row ${b.type}">
        <div><span class="label">${t(`log.${b.type}`, { n: ++count[b.type] })}</span><span class="muted">${hm(b.start)} – ${hm(b.end)}</span></div>
        <div><span class="dur mono">${hms(elapsed(b))}</span>${b.problems ? `<span class="muted">${tally(doneIn(b), solvedIn(b))}</span>` : ""}</div>
      </div>${problems.length ? `<ul class="problems">${problems.join("")}</ul>` : ""}`;
  });
  return `<div class="stats">${stat("log.workTime", total(blocks, "work"), "time")}${stat("log.restTime", total(blocks, "rest"), "time")}
      ${stat("log.problems", done)}${stat("log.solved", solved)}${stat("log.withSolution", withSolution)}</div>
    <div>${rows.join("")}</div>`;
}

const miniHtml = () => `
  <div class="mini-head"><span><img src="favicon.svg" alt="" width="18" height="18">Unstuck</span>
    <span class="mono">${t("mini.problemTime", { problem: 1, time: hms(15 * MIN - (11 * MIN + 27000)) })}</span></div>
  <div class="mini-status">${t("mini.round", { round: 1, ext: "" })}</div>
  <div class="mini-time mono">11:27</div>
  <div class="mini-bar"><div></div></div>
  <div class="mini-button">${t("btn.solved")}</div>
  <div class="mini-quiet">${t("btn.giveUp")}</div>`;

let stale = true; // the images don't match the current language and colours
let latest = 0;

/** Draws the share images, but only while the popup is open. */
async function drawImages() {
  if (!stale || !$("showcase").open) return;
  stale = false;
  const turn = ++latest;
  const stats = statsFor(exampleBlocks(), t("example.topic"));
  for (const format of CARD_FORMATS) {
    const blob = await drawCard(format, stats);
    if (turn !== latest) return; // the colours changed again meanwhile
    const img = document.querySelector(`[data-example="${format}"]`);
    const old = img.src;
    img.src = URL.createObjectURL(blob);
    if (old) URL.revokeObjectURL(old);
  }
}

function redrawImages() {
  stale = true;
  drawImages();
}

function renderExamples() {
  $("exampleHistory").innerHTML = historyHtml(exampleBlocks());
  $("exampleMini").innerHTML = miniHtml();
  redrawImages();
}

export function renderShowcase(open) {
  const dialog = $("showcase");
  if (open === dialog.open) return;
  if (!open) {
    dialog.close();
    return;
  }
  dialog.showModal();
  $("showcaseBody").scrollTop = 0;
  drawImages();
}

export function initShowcase() {
  renderExamples();
  onLanguageChange(renderExamples);
  onAppearanceChange(redrawImages);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redrawImages);
}
