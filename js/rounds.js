// Round durations: optional, stored only when they differ from the defaults.

import { DEFAULT_ROUND_MIN, ROUND_LIMITS, STORAGE_KEYS } from "./config.js";
import { $ } from "./format.js";
import { t } from "./i18n.js";
import { S } from "./state.js";

const validMin = (v) => Number.isInteger(v) && v >= ROUND_LIMITS.min && v <= ROUND_LIMITS.max;

/** The round lengths stored on an earlier visit, or the defaults when there are none that fit. */
export function storedRounds() {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEYS.rounds));
    if (Array.isArray(v) && v.length === 3 && v.every(validMin)) return v;
  } catch {}
  return DEFAULT_ROUND_MIN.slice();
}

/** Minutes for rounds 1–3. */
export let roundMin = storedRounds();

/** The time the three rounds add up to: a problem that takes longer has gone past the plan. */
export const plannedTime = () => roundMin.reduce((sum, m) => sum + m, 0) * 60000;

export const isDefaultRounds = () => roundMin.every((m, i) => m === DEFAULT_ROUND_MIN[i]);

function save() {
  try {
    if (isDefaultRounds()) localStorage.removeItem(STORAGE_KEYS.rounds);
    else localStorage.setItem(STORAGE_KEYS.rounds, JSON.stringify(roundMin));
  } catch {}
}

export function resetRounds() {
  roundMin = DEFAULT_ROUND_MIN.slice();
  save();
  renderFields();
}

export function renderFields() {
  $("fields").innerHTML = [0, 1, 2]
    .map(
      (i) => `
      <label class="field" for="r${i + 1}">
        <span class="fname">${t("settings.round", { n: i + 1 })}</span>
        <input type="number" id="r${i + 1}" data-round="${i}" value="${roundMin[i]}"
               placeholder="${DEFAULT_ROUND_MIN[i]}" min="${ROUND_LIMITS.min}" max="${ROUND_LIMITS.max}"
               step="1" inputmode="numeric" required>
      </label>`,
    )
    .join("");
}

/** Saves each valid value as it's typed; a bad one is only marked. */
export function onRoundInput(e) {
  const el = e.target.closest("[data-round]");
  if (!el) return false;
  const v = Number(el.value);
  const ok = el.value !== "" && validMin(v);
  el.setAttribute("aria-invalid", String(!ok));
  if (ok) {
    roundMin[+el.dataset.round] = v;
    save();
  }
  return true;
}

/** Leaving a field with a bad value puts the saved one back. */
export function onRoundCommit(e) {
  const el = e.target.closest("[data-round]");
  if (!el) return false;
  el.value = roundMin[+el.dataset.round];
  el.setAttribute("aria-invalid", "false");
  return true;
}

export function renderRoundsPanel(open) {
  $("settings").hidden = !open;
  $("settingsBtn").setAttribute("aria-expanded", String(open));
  $("resetRounds").disabled = isDefaultRounds();
  const invalid = !!document.querySelector('#fields [aria-invalid="true"]');
  const defaults = DEFAULT_ROUND_MIN.join(" / ");
  $("settingsNote").textContent = invalid
    ? t("settings.invalid", ROUND_LIMITS)
    : S.state === "running" || S.state === "timesup"
      ? t("settings.nextRound")
      : t(isDefaultRounds() ? "settings.default" : "settings.defaultWas", { defaults });
}
