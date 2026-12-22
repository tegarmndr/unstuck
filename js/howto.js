// "How to use", a popup: the user guide, from getting ready to sharing the result. What Unstuck is for
// and how the rounds work is in "How it works" (help.js).

import { EXTRA_MIN, PROBLEM_NAME_MAX, ROUND_LIMITS } from "./config.js";
import { $ } from "./format.js";
import { onLanguageChange, t } from "./i18n.js";

const vars = { extra: EXTRA_MIN, ...ROUND_LIMITS, chars: PROBLEM_NAME_MAX };
const items = (...keys) => keys.map((key) => `<li>${t(key, vars)}</li>`).join("");

/** Buttons by the names they have in the app, and when to press each. */
const buttonTable = (...rows) => `
  <table class="hints">
    <thead><tr><th scope="col">${t("howto.colButton")}</th><th scope="col">${t("howto.colWhen")}</th></tr></thead>
    <tbody>${rows.map(([name, when]) => `<tr><th scope="row"><b>${name}</b></th><td>${t(when, vars)}</td></tr>`).join("")}</tbody>
  </table>`;

const fold = (title, ...keys) => `
  <details>
    <summary>${t(title)}</summary>
    <ul class="tips">${items(...keys)}</ul>
  </details>`;

const howtoHtml = () => `
  <section class="sec">
    <h3>${t("howto.prepareTitle")}</h3>
    <ol class="steps">${items("howto.prepareProblems", "help.sound", "help.notifications", "help.phone")}</ol>
  </section>
  <section class="sec">
    <h3>${t("howto.workTitle")}</h3>
    <ol class="steps">${items("howto.startSession", "howto.sets", "howto.startTimer", "howto.solved", "howto.giveUp")}</ol>
  </section>
  <section class="sec">
    <h3>${t("howto.alarmTitle")}</h3>
    <p>${t("howto.alarm")}</p>
    ${buttonTable(
      [t("btn.nextRound", { round: 2 }), "howto.nextRound"],
      [t("btn.thinkMore", { min: EXTRA_MIN }), "howto.thinkMore"],
      [t("btn.solved"), "howto.solvedLate"],
      [t("btn.giveUp"), "howto.giveUpLate"],
      [t("btn.finish"), "howto.finish"],
    )}
  </section>
  <section class="sec">
    <h3>${t("howto.betweenTitle")}</h3>
    ${buttonTable(
      [t("btn.startTimer"), "howto.nextProblem"],
      [t("btn.rest"), "howto.rest"],
      [t("btn.endSession"), "howto.endSession"],
    )}
  </section>
  <div class="folds">
    ${fold("howto.shareTitle", "howto.shareTopic", "howto.shareImage", "howto.shareSend", "howto.shareDone", "help.knowShare")}
    ${fold("help.logTitle", "help.logProblems", "howto.names", "help.logSets", "help.logSolved", "help.logWithSolution")}
    ${fold("howto.miniTitle", "help.knowMini", "howto.miniButtons")}
    ${fold("howto.settingsTitle", "howto.settingsRounds", "howto.settingsLook")}
    ${fold("howto.leaveTitle", "help.knowTab", "howto.away", "howto.oneTab")}
    ${fold("howto.troubleTitle", "howto.noAlarm", "howto.noNotification", "howto.noMini", "howto.miniTabs")}
  </div>`;

const render = () => ($("howtoBody").innerHTML = howtoHtml());

export function renderHowto(open) {
  const dialog = $("howto");
  if (open === dialog.open) return;
  if (open) dialog.showModal();
  else dialog.close(); // reopens where the reader left off
}

export function initHowto() {
  render();
  onLanguageChange(render);
}
