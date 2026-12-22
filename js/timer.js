// What each button does, and how rounds start and end.

import { notify, requestNotifications, scheduleAlarm, stopAlarm, unlockAudio } from "./alarm.js";
import { EXTRA_MIN } from "./config.js";
import { $ } from "./format.js";
import { markHelpSeen } from "./help.js";
import { t } from "./i18n.js";
import { closeMini, openMini, toggleMini } from "./mini.js";
import { renderFields, resetRounds, roundMin } from "./rounds.js";
import { newProblem, openBlock, openProblem, restBlock, S, ui, workBlock } from "./state.js";

let onChange = () => {};
/** Called when the timer changes on its own (time's up), so the page can re-render. */
export const onTimerChange = (fn) => (onChange = fn);

function startRound(minutes) {
  S.roundTotal = minutes * 60000;
  S.endAt = Date.now() + S.roundTotal;
  S.state = "running";
  clearTimeout(S.timer);
  S.timer = setTimeout(timesUp, S.roundTotal);
  scheduleAlarm(S.roundTotal / 1000);
}

export function timesUp() {
  if (S.state !== "running") return;
  S.state = "timesup";
  ui.askGiveUp = false; // there are new buttons to choose from
  ui.helpOpen = ui.howtoOpen = ui.showcaseOpen = ui.inviteOpen = false; // a popup would cover the buttons to choose from
  document.body.classList.add("alarm");
  unlockAudio();
  notify(S.round < 3 ? t("notify.roundOver", { round: S.round }) : t("notify.outOfRounds"));
  onChange();
}

/** Picks the countdown up again after the session was restored. The sound has to wait for rearmAlarm(). */
export function resumeTimer() {
  ui.logOpen = S.state === "rest" || S.state === "done";
  if (S.state === "running") {
    const left = S.endAt - Date.now();
    if (left > 0) S.timer = setTimeout(timesUp, left);
    else timesUp();
  } else if (S.state === "timesup") {
    document.body.classList.add("alarm");
  }
}

/** Must be called from a click or key press: until there's been one, the page can't play sound. */
export function rearmAlarm() {
  unlockAudio();
  if (S.state === "running") scheduleAlarm((S.endAt - Date.now()) / 1000);
}

function silence() {
  stopAlarm();
  document.body.classList.remove("alarm");
}

function endProblem(solved) {
  silence();
  clearTimeout(S.timer);
  // "Finish problem" (read the solution) still counts as a problem done
  Object.assign(openProblem(), { end: Date.now(), solved });
  S.round = 0;
  S.ext = 0;
  S.state = "ready";
}

function switchBlock(block) {
  const now = Date.now();
  openBlock().end = now;
  S.blocks.push(block(now));
}

const DOUBLE_TAP = 500; // ms; the second tap of a double tap can land on the answer, which doesn't count
let askedAt = 0;

/** Keyed by the buttons' data-action. The page re-renders after each one. */
export const actions = {
  startSession() {
    unlockAudio();
    requestNotifications();
    S.blocks = [workBlock(Date.now())];
    S.problemNo = 0;
    S.set = "";
    S.state = "ready";
  },
  startProblem() {
    unlockAudio();
    openMini(); // if it is on; has to happen inside the click
    S.problemNo++;
    openBlock().problems.push(newProblem(S.problemNo, Date.now(), S.set));
    S.round = 1;
    S.ext = 0;
    startRound(roundMin[0]);
  },
  nextRound() {
    silence();
    S.round++;
    openProblem().round = S.round;
    S.ext = 0;
    startRound(roundMin[S.round - 1]);
  },
  extend() {
    silence();
    S.ext++;
    openBlock().extraMin += EXTRA_MIN;
    startRound(EXTRA_MIN);
  },
  solved: () => endProblem(true),
  finish: () => endProblem(false),
  /** Asks first, on the page itself: a browser dialog would stop the clock and may not show over the mini timer. */
  giveUp() {
    if (S.state === "timesup") silence();
    ui.askGiveUp = true;
    askedAt = Date.now();
  },
  keepTrying() {
    ui.askGiveUp = false;
  },
  seeSolution() {
    if (Date.now() - askedAt < DOUBLE_TAP) return;
    silence();
    clearTimeout(S.timer);
    ui.askGiveUp = false;
    S.state = "solution";
  },
  rest() {
    switchBlock(restBlock);
    S.state = "rest";
    ui.logOpen = true; // the log opens by itself while resting
  },
  backToWork() {
    switchBlock(workBlock);
    S.state = "ready";
  },
  /** Stops the clock and shows the summary; the session is only cleared by Done. */
  endSession() {
    if (!confirm(t("confirm.endSession"))) return;
    silence();
    clearTimeout(S.timer);
    closeMini();
    openBlock().end ??= Date.now();
    S.round = 0;
    S.state = "done";
    ui.logOpen = true;
  },
  /** Clears the session for good, the stored one too. */
  finishSession() {
    if (!confirm(t("confirm.finishSession"))) return;
    S.blocks = [];
    S.problemNo = 0;
    S.set = "";
    S.state = "idle";
    ui.logOpen = false;
  },
  toggleSettings() {
    ui.settingsOpen = !ui.settingsOpen;
    if (ui.settingsOpen) {
      renderFields();
      setTimeout(() => $("r1").focus()); // once the panel is shown
    }
  },
  resetRounds,
  toggleLog() {
    ui.logOpen = !ui.logOpen;
  },
  toggleMini,
  openHelp() {
    ui.helpOpen = true;
    markHelpSeen(); // opening it from the link also counts as seeing what's new
  },
  closeHelp() {
    ui.helpOpen = false;
    markHelpSeen();
  },
  openHowto() {
    ui.howtoOpen = true;
  },
  closeHowto() {
    ui.howtoOpen = false;
  },
  openShowcase() {
    ui.showcaseOpen = true;
  },
  closeShowcase() {
    ui.showcaseOpen = false;
  },
  openInvite() {
    ui.inviteOpen = true;
  },
  closeInvite() {
    ui.inviteOpen = false;
  },
};
