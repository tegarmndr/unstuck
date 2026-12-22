import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { freshPage, localStorage } from "./helpers/browser.js";

const { applyStatic, currentLanguage, LANGUAGES, locale, onLanguageChange, setLanguage, startingLanguage, STRINGS, t } =
  await import("../js/i18n.js");
const { en } = STRINGS;
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g))].sort();

for (const lang of LANGUAGES.filter((l) => l !== "en")) {
  test(`${lang} has the same texts as English`, () => {
    assert.deepEqual(Object.keys(STRINGS[lang]).sort(), Object.keys(en).sort());
  });

  test(`${lang} uses the same placeholders as English`, () => {
    for (const [key, text] of Object.entries(en)) {
      const other = STRINGS[lang][key];
      // A text can be a function in one language only, where a plural needs it
      if (typeof text === "string" && typeof other === "string") {
        assert.deepEqual(placeholders(other), placeholders(text), key);
      }
    }
  });
}

test("every text index.html asks for exists", () => {
  const html = read("index.html");
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]);
  for (const [, pairs] of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    keys.push(...pairs.split(";").map((pair) => pair.split(":")[1]));
  }
  assert.ok(keys.length > 0);
  assert.deepEqual(
    keys.filter((k) => !(k in en)),
    [],
  );
});

test("every text the code names exists", () => {
  // Any quoted "group.name" whose group is one of the dictionary's. Keys put together from parts aren't seen.
  const groups = [
    ...new Set(
      Object.keys(en)
        .filter((k) => k.includes("."))
        .map((k) => k.split(".")[0]),
    ),
  ];
  const key = new RegExp(`"((?:${groups.join("|")})\\.\\w+)"`, "g");
  const files = readdirSync(new URL("../js", import.meta.url)).filter((f) => f !== "i18n.js");
  const named = files.flatMap((f) => [...read(`js/${f}`).matchAll(key)].map((m) => [f, m[1]]));
  assert.ok(named.length > 0);
  assert.deepEqual(
    named.filter(([, k]) => !(k in en)),
    [],
  );
});

// The language on the page

beforeEach(() => {
  freshPage();
  localStorage.clear();
  setLanguage("en", { remember: false });
});

/** The browser's language list, as the page reads it. */
function browserSays(languages, language) {
  Object.defineProperty(navigator, "languages", { value: languages, configurable: true, writable: true });
  Object.defineProperty(navigator, "language", { value: language, configurable: true, writable: true });
}

test("a language picked before is used; until then, Indonesian if it's anywhere in the browser's list", (t) => {
  t.after(() => browserSays(["en"], "en"));
  const cases = [
    [["en"], "en", null, "en"],
    [["en-US", "id-ID"], "en-US", null, "id"],
    [["in"], "in", null, "id"], // an older code for Indonesian
    [[], "id", null, "id"],
    [undefined, undefined, null, "en"],
    [["id"], "id", "en", "en"],
    [["en"], "en", "id", "id"],
    [["id"], "id", "fr", "id"], // not a language we have
  ];
  for (const [languages, language, picked, expected] of cases) {
    browserSays(languages, language);
    localStorage.clear();
    if (picked) localStorage.setItem("unstuck-lang", picked);
    assert.equal(startingLanguage(), expected, JSON.stringify({ languages, picked }));
  }
});

test("when storage can't be read, the browser's language is used", (t) => {
  t.mock.method(Storage.prototype, "getItem", () => {
    throw new Error("Blocked");
  });
  assert.equal(startingLanguage(), "en");
});

test("picking a language changes the page's text and remembers the pick", () => {
  const heard = [];
  onLanguageChange((lang) => heard.push(lang));
  setLanguage("id");
  assert.deepEqual([currentLanguage(), document.documentElement.lang, locale()], ["id", "id", "id-ID"]);
  assert.equal(document.querySelector('#invite [data-i18n="invite.title"]').textContent, "Bagikan Unstuck");
  assert.equal(document.getElementById("shareTopic").placeholder, "Contoh: Trigonometri");
  assert.deepEqual(
    [...document.querySelectorAll("[data-lang-choice]")].map((b) => b.getAttribute("aria-pressed")),
    ["false", "true", "false", "true"],
  );
  assert.equal(localStorage.getItem("unstuck-lang"), "id");
  assert.deepEqual(heard, ["id"]);
});

test("a language applied without picking it isn't remembered, and one we don't have is English", () => {
  setLanguage("id", { remember: false });
  assert.equal(localStorage.getItem("unstuck-lang"), null);
  setLanguage("fr");
  assert.equal(currentLanguage(), "en");
});

test("a pick that can't be stored still changes the language", (t) => {
  t.mock.method(Storage.prototype, "setItem", () => {
    throw new Error("Storage is full");
  });
  setLanguage("id");
  assert.equal(currentLanguage(), "id");
});

test("the text in another window, like the mini timer, can be filled in too", () => {
  const root = document.createElement("div");
  root.innerHTML =
    '<b data-i18n="btn.startSession"></b><input data-i18n-attr="placeholder:share.topicPlaceholder;title:btn.startSession">';
  setLanguage("id", { remember: false });
  applyStatic(root);
  const input = root.querySelector("input");
  assert.deepEqual(
    [root.querySelector("b").textContent, input.placeholder, input.title],
    ["Mulai sesi", "Contoh: Trigonometri", "Mulai sesi"],
  );
});

test("a text fills in its placeholders, and leaves the ones it isn't given", () => {
  assert.equal(t("settings.invalid", { min: 1, max: 180 }), "Use a whole number from 1 to 180.");
  assert.equal(t("settings.round"), "Round {n}");
});

test("a missing text shows its key and is reported", (t2) => {
  const warn = t2.mock.method(console, "warn", () => {});
  assert.equal(t("btn.nothing"), "btn.nothing");
  assert.deepEqual(warn.mock.calls[0].arguments, ['i18n: missing key "btn.nothing"']);
});

test("texts that depend on numbers read right in each language", () => {
  const read = (lang) => {
    setLanguage(lang, { remember: false });
    const headline = (done, solved) => t("share.headline", { done, solved });
    return {
      headlines: [headline(0, 0), headline(1, 1), headline(3, 3), headline(3, 2), headline(1, 0), headline(3, 0)],
      counts: [1, 2].map((done) => t("share.problemCount", { done })),
      durations: [t("share.duration", { h: 0, m: 45 }), t("share.duration", { h: 2, m: 5 })],
      tallies: [
        t("tally", { done: 1, solved: 1, withSolution: 0 }),
        t("tally", { done: 3, solved: 2, withSolution: 1 }),
      ],
      extra: [0, 1, 3].map((count) => t("ext", { count, min: 5 })),
      texts: [
        t("share.text", { topic: "", duration: "45m", done: 0, solved: 0 }),
        t("share.text", { topic: "Graphs", duration: "45m", done: 1, solved: 1 }),
        t("share.text", { topic: "", duration: "1h 05m", done: 3, solved: 2 }),
      ],
    };
  };
  assert.deepEqual(read("en"), {
    headlines: [
      "Put in the practice today",
      "Solved it on my own",
      "3 for 3, all solved on my own",
      "Solved 2 of 3 problems on my own",
      "Worked through a problem and learned from the solution",
      "Worked through 3 problems and learned every solution",
    ],
    counts: ["1 problem", "2 problems"],
    durations: ["45m", "2h 05m"],
    tallies: ["1 problem · 1 solved", "3 problems · 2 solved · 1 with solution"],
    extra: ["", " · +5\u00a0min", " · +5\u00a0×3"], // kept together if the label wraps
    texts: [
      "Today on Unstuck: 45m of focused practice 💪",
      "Today on Unstuck (Graphs): 45m of focused practice · 1 problem · 1 solved on my own 💪",
      "Today on Unstuck: 1h 05m of focused practice · 3 problems · 2 solved on my own 💪",
    ],
  });
  assert.deepEqual(read("id"), {
    headlines: [
      "Hari ini tetap latihan",
      "1 soal berhasil kukerjakan sendiri",
      "3 soal, semuanya berhasil kukerjakan sendiri",
      "2 dari 3 soal berhasil kukerjakan sendiri",
      "Mengerjakan satu soal dan belajar dari pembahasannya",
      "Mengerjakan 3 soal dan belajar dari setiap pembahasannya",
    ],
    counts: ["1 soal", "2 soal"],
    durations: ["45m", "2j 05m"],
    tallies: ["1 soal · 1 berhasil", "3 soal · 2 berhasil · 1 pembahasan"],
    extra: ["", " · +5\u00a0mnt", " · +5\u00a0×3"],
    texts: [
      "Hari ini di Unstuck: latihan 45m 💪",
      "Hari ini di Unstuck (Graphs): latihan 45m · 1 soal · 1 berhasil kukerjakan sendiri 💪",
      "Hari ini di Unstuck: latihan 1h 05m · 3 soal · 2 berhasil kukerjakan sendiri 💪",
    ],
  });
});
