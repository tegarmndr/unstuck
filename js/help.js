// Guidance for people who open the link with no other explanation: one line under the buttons
// that says what to do in the current state, and a "How it works" dialog: what it's for and how the
// rounds work. The user guide is in howto.js.

import { EXTRA_MIN, STORAGE_KEYS } from "./config.js";
import { $ } from "./format.js";
import { t } from "./i18n.js";
import { roundMin } from "./rounds.js";
import { S, ui } from "./state.js";

// Bump when the guide gains something returning visitors should notice; the link then shows "New".
// 1: first guide. 2: sharing a session. 3: colour palettes. 4: Bahasa Indonesia.
// 5: Unstuck only keeps time; the guide says what you may open in each round.
// 6: naming problems, and choosing what the share image shows.
// 7: the session is still there after a refresh or a closed tab.
// 8: example results in "What you get", and every button in "How to use".
// 9: seeing the solution in any round.
// 10: problem sets.
const HELP_VERSION = 10;

/** The guide version this visitor has seen: 0 if never, 1 for the "1" stored before versions existed. */
function seenVersion() {
  try {
    return Number(localStorage.getItem(STORAGE_KEYS.helpSeen)) || 0;
  } catch (e) {
    return HELP_VERSION; // no storage: don't nag
  }
}

/** True until the visitor has closed the guide once; then it stays closed on later visits. */
export const isFirstVisit = () => seenVersion() === 0;

/** Returning visitor who hasn't seen what's new in the guide. */
export const hasNewInGuide = () => seenVersion() > 0 && seenVersion() < HELP_VERSION;

export function markHelpSeen() {
  try {
    localStorage.setItem(STORAGE_KEYS.helpSeen, String(HELP_VERSION));
  } catch (e) {}
}

/** What to know right after a session was put back, or "". */
function restoredText() {
  const { timeAway, expired } = ui.restored;
  if (expired) return t("restored.expired");
  if (S.state === "running") return t(timeAway ? "restored.runningAway" : "restored.running");
  return timeAway ? t("restored.away") : "";
}

/** What to do now, for the current state. */
function guideText() {
  const restored = ui.restored && restoredText();
  if (restored) return restored;
  const [r1, r2, r3] = roundMin;
  const min = EXTRA_MIN;
  if (ui.askGiveUp) return t("giveUp.note");
  switch (S.state) {
    case "idle":
      return t("guide.idle");
    case "ready":
      return t("guide.ready", { r1 });
    case "running":
      if (S.ext) return t("guide.extra", { min });
      return t(`guide.round${S.round}`);
    case "timesup":
      if (S.round < 3) return t(`guide.timesUp${S.round}`, { mins: S.round === 1 ? r2 : r3, min });
      return t("guide.outOfRounds");
    case "solution":
      return t("guide.solution");
    case "rest":
      return t("guide.rest");
    case "done":
      return t("guide.done");
  }
  return "";
}

function helpHtml() {
  const row = (name, use, minutes) => `
        <tr>
          <th scope="row"><b>${name}</b>${minutes ? `<span>${t("help.minutes", { min: minutes })}</span>` : ""}</th>
          <td>${t(use)}</td>
        </tr>`;
  const link = (action, label) =>
    `<button type="button" class="link" data-action="${action}" aria-haspopup="dialog">${t(label)}</button>`;
  return `
    <section class="sec">
      <h3>${t("help.whatTitle")}</h3>
      <p>${t("help.what")}
        ${link("openShowcase", "showcase.open")}</p>
    </section>

    <section class="sec">
      <h3>${t("help.focusTitle")}</h3>
      <p>${t("help.focus")}</p>
    </section>

    <section class="sec">
      <h3>${t("help.roundsTitle")}</h3>
      <p>${t("help.lead")}</p>
      <table class="hints">
        <thead><tr><th scope="col">${t("help.colRound")}</th><th scope="col">${t("help.colUse")}</th></tr></thead>
        <tbody>${roundMin.map((m, i) => row(t("pip.round", { n: i + 1 }), `help.use${i + 1}`, m)).join("")}${row(t("help.after"), "help.useAfter")}
        </tbody>
      </table>
      <p class="note">${t("help.own")}</p>
      <p>${t("howto.mention")}
        ${link("openHowto", "howto.open")}</p>
    </section>

    <section class="sec">
      <h3>${t("help.habitTitle")}</h3>
      <p>${t("help.habit")}</p>
    </section>

    <section class="sec">
      <h3>${t("help.whyTitle")}</h3>
      <p>${t("help.why")}</p>
    </section>`;
}

export function renderGuide() {
  $("guide").textContent = guideText();
}

let shownHtml = "";
let scrolledTo = 0; // where the reader left off, for when they open the guide again

export function renderHelp(open) {
  const dialog = $("help");
  const body = $("helpBody");
  $("helpNew").hidden = open || !hasNewInGuide();

  if (open) {
    // Only when the text changed (language, round lengths): a redraw would lose a text selection
    const html = helpHtml();
    if (html !== shownHtml) body.innerHTML = shownHtml = html;
    if (!dialog.open) {
      dialog.showModal();
      body.scrollTop = scrolledTo;
    }
  } else if (dialog.open) {
    scrolledTo = body.scrollTop;
    dialog.close();
  }
}

/** Escape and a click outside a popup close it too, like its button. */
export function initPopup(dialog, close) {
  let pressedOutside = false; // so selecting text and letting go outside doesn't close it
  dialog.addEventListener("pointerdown", (e) => (pressedOutside = e.target === dialog));
  dialog.addEventListener("click", (e) => e.target === dialog && pressedOutside && close());
  dialog.addEventListener("cancel", (e) => {
    if (e.target !== dialog) return;
    e.preventDefault();
    close();
  });
}
