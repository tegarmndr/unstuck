// Draws the page and the mini timer from the session state. render() rebuilds the structure after
// something happens; tick() updates the numbers four times a second. All times come from Date.now(),
// so nothing drifts.

import { EXTRA_MIN, PROBLEM_NAME_MAX } from "./config.js";
import { $, clamp01, hm, hms, mmss, tzName, tzOffset } from "./format.js";
import { renderGuide, renderHelp } from "./help.js";
import { renderHowto } from "./howto.js";
import { t } from "./i18n.js";
import { icon } from "./icons.js";
import { renderInvite } from "./invite.js";
import { MINI_SUPPORTED, mini, miniOn } from "./mini.js";
import { plannedTime, renderRoundsPanel, roundMin } from "./rounds.js";
import { fillTopic } from "./share.js";
import { renderShowcase } from "./showcase.js";
import {
  doneIn,
  doneTotal,
  elapsed,
  extLabel,
  findProblem,
  numberOf,
  openBlock,
  openProblem,
  problemTime,
  S,
  setOf,
  solvedIn,
  solvedTotal,
  sumBlocks,
  tally,
  ui,
} from "./state.js";
import { timesUp } from "./timer.js";

/** 24-hour "16:54:47" in every language (some locales would use dots). */
function clockTime(ts) {
  const d = new Date(ts);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
}

const RING_LENGTH = 691.15; // 2πr for the ring's r = 110

const button = (action, label, kind, ico) =>
  `<button type="button" class="b-${kind}" data-action="${action}">${ico ? icon(ico) : ""}${label}</button>`;

/** The buttons for the current state. The mini timer's (compact) are shorter and have no icons. */
function buttonsFor(compact) {
  const b = (action, label, kind, ico) => button(action, label, kind, compact ? "" : ico);
  if (ui.askGiveUp) {
    return (
      (compact ? "" : `<p class="ask">${t("giveUp.ask")}</p>`) +
      b("keepTrying", t("btn.keepTrying"), "ghost") +
      b("seeSolution", t(compact ? "btn.seeSolutionShort" : "btn.seeSolution"), "primary")
    );
  }
  const giveUp = `<div class="sub">${b("giveUp", t("btn.giveUp"), "quiet", "flag")}</div>`;
  switch (S.state) {
    case "idle":
      return b("startSession", t("btn.startSession"), "primary", compact ? "" : "play");
    case "ready":
      return compact
        ? b("startProblem", t("btn.startTimer"), "primary")
        : b("startProblem", t("btn.startTimer"), "primary", "play") +
            b("rest", t("btn.rest"), "ghost", "coffee") +
            `<div class="sub">${b("endSession", t("btn.endSession"), "quiet", "stop")}</div>`;
    case "running":
      return b("solved", t("btn.solved"), "ok", "check") + giveUp;
    case "timesup": {
      const more = b(
        "extend",
        t(compact ? "btn.thinkMoreShort" : "btn.thinkMore", { min: EXTRA_MIN }),
        "ghost",
        "clock",
      );
      if (S.round < 3) {
        const next = t(compact ? "btn.nextRoundShort" : "btn.nextRound", { round: S.round + 1 });
        return b("nextRound", next, "warn", "next") + more + b("solved", t("btn.solved"), "ok", "check") + giveUp;
      }
      return more + b("finish", t("btn.finish"), "primary", "flag");
    }
    case "solution":
      return b("finish", t("btn.finish"), "primary", "flag");
    case "rest":
      return b("backToWork", t("btn.backToWork"), "primary", "work");
    default: // "done"
      return compact ? "" : b("finishSession", t("btn.done"), "primary", "check");
  }
}

function renderPips() {
  $("pips").hidden = S.state === "rest" || S.state === "done";
  $("pips").innerHTML = [0, 1, 2]
    .map((i) => {
      const n = i + 1;
      const done = S.round > n || (S.round === n && (S.state === "timesup" || S.state === "solution"));
      const cur = S.round === n && S.state === "running";
      const time = t("pip.time", { min: roundMin[i], ext: cur ? extLabel() : "" });
      return `<span class="pip ${done ? "done" : cur ? "cur" : ""}"><small>${t("pip.round", { n })}</small>${time}</span>`;
    })
    .join("");
}

export function render() {
  document.body.dataset.state = S.state;
  renderHelp(ui.helpOpen);
  renderHowto(ui.howtoOpen);
  renderShowcase(ui.showcaseOpen);
  renderInvite(ui.inviteOpen);
  renderRoundsPanel(ui.settingsOpen);
  $("actions").innerHTML = buttonsFor(false);
  renderGuide();
  renderPips();
  renderSetField();
  fillTopic();

  // History and Mini timer are always there, so nothing appears out of nowhere once a session starts.
  $("summary").hidden = !ui.logOpen;
  $("summary").classList.toggle("empty", S.blocks.length === 0);
  $("logBtn").setAttribute("aria-expanded", String(ui.logOpen));
  $("miniWrap").hidden = !MINI_SUPPORTED;
  document.querySelector('[data-action="toggleMini"]').setAttribute("aria-checked", String(miniOn));
  $("miniState").textContent = t(miniOn ? "bar.miniOn" : "bar.miniOff");
  // On but closed while a problem or rest is on: say how to get it back, or it looks broken.
  // Not before the first problem: Start timer opens it then.
  $("miniNote").hidden = !(miniOn && !mini && !["idle", "ready", "done"].includes(S.state));

  if (mini) {
    const d = mini.document;
    d.body.dataset.state = S.state;
    d.body.classList.toggle("alarm", document.body.classList.contains("alarm"));
    d.getElementById("mActs").innerHTML = buttonsFor(true);
  }
  tick();
}

const inProblem = () => ["running", "timesup", "solution"].includes(S.state);

/** Between problems and during one: the set can be typed before a problem, or once it has started. */
function renderSetField() {
  const field = $("setField");
  field.hidden = !(S.state === "ready" || inProblem());
  const input = $("setInput");
  if (input !== document.activeElement && input.value !== S.set) input.value = S.set;
}

/** The set of the problem being worked on, or "" between problems and when it's in none. */
const openSet = () => (inProblem() ? setOf(openProblem()) : "");

/** Countdown text, label under it, ring fill (0–1) and the label above the ring, for the current state. */
function timerView(now) {
  const problem = inProblem() ? t("top.problem", { problem: numberOf(openProblem()) }) : "";
  switch (S.state) {
    case "idle":
      return { cd: mmss(roundMin[0] * 60000), phase: t("phase.notStarted"), frac: 1, label: t("top.noProblem") };
    case "ready":
      return {
        cd: mmss(roundMin[0] * 60000),
        phase: t("phase.ready"),
        frac: 1,
        label: tally(doneTotal(), solvedTotal()),
      };
    case "running": {
      const left = S.endAt - now;
      return {
        left,
        cd: mmss(left),
        phase: t("phase.round", { round: S.round, ext: extLabel() }),
        frac: left / S.roundTotal,
        label: problem,
      };
    }
    case "timesup":
      return {
        cd: "00:00",
        phase: t(S.round < 3 ? "phase.timesUp" : "phase.outOfRounds"),
        frac: 0,
        label: problem,
      };
    case "solution":
      return { cd: "00:00", phase: t("phase.outOfRounds"), frac: 0, label: problem };
    case "rest": {
      const r = now - openBlock().start;
      return {
        cd: r >= 3600000 ? hms(r) : hms(r).slice(3),
        phase: t("phase.resting"),
        frac: 1,
        label: t("top.resting"),
      };
    }
    case "done": {
      const work = sumBlocks("work", now);
      return {
        cd: work >= 3600000 ? hms(work) : hms(work).slice(3),
        phase: t("phase.complete"),
        frac: 1,
        label: tally(doneTotal(), solvedTotal()),
      };
    }
  }
}

/** Times longer than 00:00 (01:13:00, or 100:00 in a long round) get smaller digits, to stay inside the ring. */
function showTime(el, time) {
  el.textContent = time;
  el.classList.toggle("long", time.length > 5);
}

export function tick() {
  const now = Date.now();
  $("clock").textContent = clockTime(now);
  $("tz").textContent = `${tzName} · ${tzOffset()}`;

  // How long the open problem has taken, so a few "+5 min" don't add up unnoticed. Past the planned
  // rounds it turns to the warning colour. The page shows it next to the session; the mini timer, short
  // of room, shows it instead of the session.
  const work = sumBlocks("work", now);
  const problem = problemTime(now);
  const over = problem !== null && problem > plannedTime();
  $("session").textContent = hms(work);
  $("sessionNote").textContent = S.state === "rest" ? t("top.paused") : "";
  $("problemClock").textContent = problem === null ? "" : hms(problem);
  const set = openSet();
  $("setName").textContent = set ? `${set} · ` : "";
  $("setName").title = set;
  $("problemWrap").classList.toggle("over", over);

  const v = timerView(now);
  if (S.state === "running" && v.left <= 0) {
    timesUp(); // backup in case the round's setTimeout fired late
    return;
  }
  document.body.classList.toggle("lastmin", S.state === "running" && v.left <= 60000);

  showTime($("countdown"), v.cd);
  $("phase").textContent = v.phase;
  $("problemLabel").textContent = v.label;
  $("ringFg").style.strokeDashoffset = RING_LENGTH * (1 - clamp01(v.frac));

  // Live status first (stays readable on narrow tabs), app name last so the tab is always identifiable.
  const titleKey = {
    running: "title.running",
    timesup: "title.timesUp",
    solution: "title.solution",
    rest: "title.rest",
    done: "title.done",
  };
  document.title = t(titleKey[S.state] ?? "title.idle", { cd: v.cd, round: S.round });

  if (ui.logOpen && S.blocks.length) renderSummary(now);
  if (mini) tickMini(v, work, problem, over, set);
}

function tickMini(v, work, problem, over, set) {
  const d = mini.document;
  const clock = d.getElementById("mSession");
  clock.textContent =
    S.state === "idle"
      ? ""
      : problem !== null
        ? t("mini.problemTime", { problem: numberOf(openProblem()), time: hms(problem) })
        : t("mini.session", { time: hms(work), paused: S.state === "rest" ? t("top.paused") : "" });
  clock.classList.toggle("over", over);
  d.getElementById("mSet").textContent = set;
  showTime(d.getElementById("mCd"), v.cd);
  d.getElementById("mStatus").textContent = ui.askGiveUp
    ? t("giveUp.askShort")
    : S.state === "running"
      ? t("mini.round", { round: S.round, ext: extLabel() })
      : S.state === "timesup"
        ? t(S.round < 3 ? "mini.timesUp" : "mini.outOfRounds", { round: S.round })
        : S.state === "solution"
          ? t("mini.outOfRounds", { round: S.round })
          : S.state === "rest"
            ? t("mini.resting")
            : v.phase;
  d.getElementById("mBar").style.width = `${clamp01(v.frac) * 100}%`;
  d.body.classList.toggle("lastmin", document.body.classList.contains("lastmin"));
}

/** A block's problems in runs of the same set, in the order they were worked on. */
function runsOf(problems) {
  const runs = [];
  for (const p of problems) {
    const run = runs.at(-1);
    if (run && run.set === setOf(p)) run.problems.push(p);
    else runs.push({ set: setOf(p), problems: [p] });
  }
  return runs;
}

const usesSets = () => S.blocks.some((b) => b.problems?.some((p) => setOf(p)));

/** A name you can type over, how it ended and how long it took. */
function problemRow(p) {
  const n = numberOf(p);
  const result = t(p.end === null ? "log.inRound" : p.solved ? "log.solvedInRound" : "log.usedSolution", {
    round: p.round,
  });
  return `<li>
      <label class="problem-name" title="${t("log.rename")}">
        <input type="text" data-problem="${p.n}" maxlength="${PROBLEM_NAME_MAX}" placeholder="${t("log.problem", { n })}"
          aria-label="${t("log.nameOf", { n })}" autocomplete="off" spellcheck="false">${icon("pencil")}
      </label>
      <span class="muted">${result}</span><span class="mono" data-dur></span>
    </li>`;
}

/**
 * The set's name over its problems, which you can type over to rename the set for all of them. Once
 * any problem has a set, problems without one get a heading too, so they don't look like part of the
 * set above them, and so they can be put in one.
 */
function setHead(run, alone) {
  const done = run.problems.filter((p) => p.end !== null);
  const solved = done.filter((p) => p.solved).length;
  const ns = run.problems.map((p) => p.n).join(" ");
  // Alone in its block, the set's count and time would only repeat the block's
  const totals = alone
    ? "<span></span><span></span>"
    : `<span class="muted">${tally(done.length, solved)}</span><span class="mono" data-dur></span>`;
  return `<li class="set-head">
      <label class="problem-name" title="${t("log.renameSet")}">
        <input type="text" data-set="${ns}" maxlength="${PROBLEM_NAME_MAX}" placeholder="${t("log.noSet")}"
          aria-label="${t("log.setName")}" autocomplete="off" spellcheck="false">${icon("pencil")}
      </label>
      ${totals}
    </li>`;
}

/** The problems of a work block, under the name of their set once sets are used. */
function problemRows(block) {
  if (!block.problems?.length) return "";
  if (!usesSets()) return `<ul class="problems">${block.problems.map(problemRow).join("")}</ul>`;
  const runs = runsOf(block.problems);
  const rows = runs.map(
    (run) =>
      `${setHead(run, runs.length === 1)}<li class="set-problems"><ul>${run.problems.map(problemRow).join("")}</ul></li>`,
  );
  return `<ul class="problems sets">${rows.join("")}</ul>`;
}

/** What each [data-dur] in a block's rows shows, in the order drawn: the block, then each set heading and problem. */
function timedIn(block) {
  if (!block.problems?.length || !usesSets()) return [block, ...(block.problems ?? [])];
  const runs = runsOf(block.problems);
  return [block, ...runs.flatMap((run) => (runs.length === 1 ? run.problems : [{ run }, ...run.problems]))];
}

const durationOf = (x, now) => (x.run ? x.run.problems.reduce((sum, p) => sum + elapsed(p, now), 0) : elapsed(x, now));

let shownRows = "";

/**
 * Redraws the list only when something in it changed, so a name can be typed while the durations
 * keep running. If it does change mid-typing, the cursor goes back where it was.
 */
function renderRows(html) {
  if (html === shownRows) return;
  const typing = document.activeElement?.closest("#rows [data-problem], #rows [data-set]");
  const cursor = typing && [typing.selectionStart, typing.selectionEnd];
  $("rows").innerHTML = shownRows = html;
  if (!typing) return;
  const input = $("rows").querySelector(
    typing.dataset.problem ? `[data-problem="${typing.dataset.problem}"]` : `[data-set="${typing.dataset.set}"]`,
  );
  if (!input) return;
  input.value = typing.value;
  input.focus({ preventScroll: true });
  input.setSelectionRange(...cursor);
}

/** Only once the session has a block. */
function renderSummary(now) {
  $("startedAt").textContent = t("log.started", { time: hm(S.blocks[0].start) });
  $("workTime").textContent = hms(sumBlocks("work", now));
  $("restTime").textContent = hms(sumBlocks("rest", now));
  $("problemCount").textContent = doneTotal();
  $("solvedCount").textContent = solvedTotal();
  $("withSolutionCount").textContent = doneTotal() - solvedTotal();

  let w = 0;
  let r = 0;
  const html = S.blocks
    .map((b) => {
      const isRest = b.type === "rest";
      const label = isRest ? t("log.rest", { n: ++r }) : t("log.work", { n: ++w });
      const range = `${hm(b.start)} – ${b.end ? hm(b.end) : t("log.now")}`;
      const note = isRest ? (b.end === null ? t("log.now") : "") : tally(doneIn(b), solvedIn(b), true);
      const extra =
        (b.extraMin ? `<span class="muted">${t("log.extra", { min: b.extraMin })}</span>` : "") +
        (b.away ? `<span class="muted">${t("log.away", { time: hms(b.away) })}</span>` : "");
      return `<div class="row ${isRest ? "rest" : ""}">
        <div><span class="label">${label}</span><span class="muted">${range}</span></div>
        <div><span class="dur mono" data-dur></span><span class="muted">${note}</span>${extra}</div>
      </div>${problemRows(b)}`;
    })
    .join("");
  renderRows(html);

  // Durations and names are filled in after, in the order drawn: each block, then its sets and problems
  const timed = S.blocks.flatMap(timedIn);
  $("rows")
    .querySelectorAll("[data-dur]")
    .forEach((el, i) => {
      el.textContent = hms(durationOf(timed[i], now));
    });
  const fill = (input, value) => {
    if (input !== document.activeElement && input.value !== value) input.value = value;
  };
  $("rows")
    .querySelectorAll("[data-problem]")
    .forEach((input) => fill(input, findProblem(Number(input.dataset.problem)).name));
  $("rows")
    .querySelectorAll("[data-set]")
    .forEach((input) => fill(input, setOf(findProblem(Number(input.dataset.set.split(" ")[0])))));
}
