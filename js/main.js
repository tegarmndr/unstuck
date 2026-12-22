import { $ } from "./format.js";
import { initPopup, isFirstVisit, renderGuide } from "./help.js";
import { initHowto } from "./howto.js";
import { applyStatic, currentLanguage, onLanguageChange, setLanguage } from "./i18n.js";
import { initInvite, inviteActions } from "./invite.js";
import { configureMini } from "./mini.js";
import { render, tick } from "./render.js";
import { onRoundCommit, onRoundInput, renderFields } from "./rounds.js";
import { initSession, isSaved, saveSession } from "./session.js";
import { S, findProblem, renameSet, setCurrentSet, ui } from "./state.js";
import { initShare, setShareFormat, shareActions } from "./share.js";
import { initShowcase } from "./showcase.js";
import { palette, setPalette, setTheme, theme } from "./theme.js";
import { actions, onTimerChange, rearmAlarm } from "./timer.js";

const allActions = { ...actions, ...shareActions, ...inviteActions };

/** One click handler for the page and the mini timer: theme, colour, language and image shape buttons, then data-action buttons. */
function onClick(e) {
  const themeButton = e.target.closest("[data-theme-choice]");
  if (themeButton) {
    setTheme(themeButton.dataset.themeChoice);
    return;
  }
  const langButton = e.target.closest("[data-lang-choice]");
  if (langButton) {
    setLanguage(langButton.dataset.langChoice);
    return;
  }
  const paletteButton = e.target.closest("[data-palette-choice]");
  if (paletteButton) {
    setPalette(paletteButton.dataset.paletteChoice);
    return;
  }
  const formatButton = e.target.closest("[data-share-format]");
  if (formatButton) {
    setShareFormat(formatButton.dataset.shareFormat);
    return;
  }
  const button = e.target.closest("[data-action]");
  const action = button && allActions[button.dataset.action];
  if (!action) return;
  action();
  update();
}

/** After the session changed: draw it and keep it. */
function update() {
  render();
  saveSession();
}

document.addEventListener("click", onClick);
$("fields").addEventListener("input", (e) => onRoundInput(e) && render());
$("fields").addEventListener("change", (e) => onRoundCommit(e) && render());

// Naming a problem in the history: saved as you type, and Enter finishes.
$("rows").addEventListener("input", (e) => {
  const problem = findProblem(Number(e.target.dataset.problem));
  if (!problem) return;
  problem.name = e.target.value.trim();
  saveSession();
});
// Renaming a set there: only once it's done, as it can join or split the sets around it.
$("rows").addEventListener("change", (e) => {
  if (!e.target.dataset.set) return;
  renameSet(e.target.dataset.set.split(" ").map(Number), e.target.value.trim());
  update();
});
$("rows").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing && e.target.matches("[data-problem], [data-set]")) e.target.blur();
});

// The set the problems go in: saved as you type, and Enter finishes.
$("setInput").addEventListener("input", (e) => {
  setCurrentSet(e.target.value.trim());
  saveSession();
});
$("setInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) e.target.blur();
});

// Ask before leaving while a round runs, as its alarm can't ring then, or if the session would be lost.
window.addEventListener("beforeunload", (e) => {
  if (S.state === "idle" || (isSaved() && S.state !== "running")) return;
  e.preventDefault();
  e.returnValue = "";
});

configureMini({ onClick, onChange: render });
onTimerChange(update);

initPopup($("help"), () => {
  allActions.closeHelp();
  render();
});
initPopup($("howto"), () => {
  allActions.closeHowto();
  render();
});
initPopup($("showcase"), () => {
  allActions.closeShowcase();
  render();
});
initPopup($("invite"), () => {
  allActions.closeInvite();
  render();
});

// First visit: open the guide once, so someone who only got the link knows what to do.
ui.helpOpen = isFirstVisit();

// Language changes re-draw everything that isn't static: buttons, labels, the guide, round fields.
onLanguageChange(() => {
  if (ui.settingsOpen) renderFields();
  render();
});

setLanguage(currentLanguage(), { remember: false });
initShare();
setTheme(theme);
setPalette(palette);
setInterval(tick, 250);
render();
initHowto();
initShowcase();
initInvite();

initSession((restored) => {
  ui.restored = restored;
  render();
  // The first click or key press lets the page play sound again
  const onFirstUse = () => {
    if (navigator.userActivation?.isActive === false) return; // Escape, for one, doesn't count
    removeEventListener("pointerup", onFirstUse, true);
    removeEventListener("keydown", onFirstUse, true);
    ui.restored = null;
    rearmAlarm();
    renderGuide(); // only the line: redrawing the buttons here would swallow the click
  };
  addEventListener("pointerup", onFirstUse, true);
  addEventListener("keydown", onFirstUse, true);
});
