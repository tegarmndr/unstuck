// Draws the share cards on a canvas, in the page's current colours. A format decides the card's shape
// and which parts of the session are on it. Also draws the image that invites people to Unstuck.

import { APP_URL, DEFAULT_ROUND_MIN } from "./config.js";
import { mmss } from "./format.js";
import { locale, t } from "./i18n.js";

const SANS = "Inter, system-ui, sans-serif";
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const WIDTH = 1080;
const PAD = 88;
const INNER = WIDTH - PAD * 2;

const STORY = { height: 1920, margin: [220, 260] };

/** margin: space above the header and below the footer; a story's is larger, as apps put buttons there. */
const FORMATS = {
  summary: { height: 1350, margin: [PAD, PAD], draw: drawSummary },
  problems: { ...STORY, draw: drawProblems },
  timeline: { height: 1080, margin: [72, 72], draw: drawTimeline },
};
export const CARD_FORMATS = Object.keys(FORMATS);

/** 7500000 → "2h 05m", 2700000 → "45m" (at least one minute) */
export function duration(ms) {
  const mins = Math.max(1, Math.round(ms / 60000));
  return t("share.duration", { h: Math.floor(mins / 60), m: mins % 60 });
}

export const headline = (s) => t("share.headline", { done: s.done, solved: s.solved, duration: duration(s.work) });

/** The page's current colours, resolved for the active theme. */
function palette() {
  const probe = document.createElement("span");
  document.body.appendChild(probe);
  const read = (token) => {
    probe.style.color = `var(${token})`;
    return getComputedStyle(probe).color;
  };
  const p = {
    bg: read("--bg"),
    surface: read("--surface"),
    sunken: read("--surface-sunken"),
    line: read("--line"),
    text: read("--text"),
    muted: read("--muted"),
    accent: read("--accent"),
    rest: read("--rest"),
  };
  probe.remove();
  return p;
}

const withAlpha = (rgb, a) => rgb.replace(/^rgb\((.*)\)$/, `rgba($1, ${a})`);

/** Splits text into lines that fit `maxWidth` at the context's current font. */
function wrap(ctx, text, maxWidth) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const line = lines[lines.length - 1];
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

/** Shortens text with "…" until it fits `maxWidth` at the context's current font. */
function fit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = [...text];
  while (chars.length && ctx.measureText(`${chars.join("").trimEnd()}…`).width > maxWidth) chars.pop();
  return `${chars.join("").trimEnd()}…`;
}

/** The items that fit in `rows` rows; if some don't, the last row is left to say how many more there are. */
function fitRows(items, rows) {
  if (items.length <= rows) return { shown: items, more: 0 };
  const shown = items.slice(0, Math.max(0, rows - 1));
  return { shown, more: items.length - shown.length };
}

/** Draws the card for a session (see sessionStats in share.js) and returns it as a PNG. */
export function drawCard(format, s) {
  const { height, margin, draw } = FORMATS[format];
  return drawImage(height, (ctx, p, logo) => {
    const date = new Date(s.date).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
    drawHeader(ctx, p, logo, margin[0], date);
    drawFooter(ctx, p, height - margin[1]);
    // What's left between the header and the footer
    draw(ctx, p, s, margin[0] + 88 + 40, height - margin[1] - 130);
  });
}

/** Draws the story that invites people to Unstuck and returns it as a PNG. */
export const drawInvite = () =>
  drawImage(STORY.height, (ctx, p, logo) => {
    const [top, bottom] = [STORY.margin[0], STORY.height - STORY.margin[1]];
    drawHeader(ctx, p, logo, top);
    drawPitch(ctx, p, top + 88 + 40, bottom - 150);
    ctx.fillStyle = p.muted;
    ctx.font = `500 36px ${SANS}`;
    ctx.fillText(t("invite.imageFree"), PAD, bottom - 84);
    ctx.fillStyle = p.accent;
    ctx.font = `600 50px ${SANS}`;
    ctx.fillText(address(), PAD, bottom - 16);
  });

/** Sets up a canvas with the fonts, the logo and the background, has `paint` fill it, and returns a PNG. */
async function drawImage(height, paint) {
  const c = Object.assign(document.createElement("canvas"), { width: WIDTH, height });
  const ctx = c.getContext("2d");
  const p = palette();

  await Promise.all(
    [`700 80px ${SANS}`, `600 40px ${SANS}`, `500 34px ${SANS}`, `700 160px ${MONO}`].map((f) =>
      document.fonts.load(f),
    ),
  );
  const logo = new Image();
  logo.src = "favicon.svg";
  await logo.decode().catch(() => {});

  drawBackground(ctx, p, height);
  paint(ctx, p, logo);

  return new Promise((resolve) => c.toBlob(resolve, "image/png"));
}

/** Background with a soft brand glow */
function drawBackground(ctx, p, height) {
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, WIDTH, height);
  const glow = ctx.createRadialGradient(WIDTH * 0.85, height * 0.08, 0, WIDTH * 0.85, height * 0.08, WIDTH * 0.9);
  glow.addColorStop(0, withAlpha(p.accent, 0.28));
  glow.addColorStop(1, withAlpha(p.accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, height);
}

/** Logo, name, and a date on the right if there is one */
function drawHeader(ctx, p, logo, y, date = "") {
  if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, PAD, y, 88, 88);
  ctx.textBaseline = "middle";
  ctx.fillStyle = p.text;
  ctx.font = `700 52px ${SANS}`;
  ctx.fillText("Unstuck", PAD + 112, y + 44);
  ctx.fillStyle = p.muted;
  ctx.font = `500 34px ${SANS}`;
  ctx.textAlign = "right";
  ctx.fillText(date, WIDTH - PAD, y + 44);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/** The app's address as people read it, without https:// */
const address = () => APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Tagline and address, ending at `bottom` */
function drawFooter(ctx, p, bottom) {
  ctx.fillStyle = p.line;
  ctx.fillRect(PAD, bottom - 96, INNER, 2);
  ctx.font = `500 30px ${SANS}`;
  const tagline = t("tagline");
  const oneLine = ctx.measureText(tagline).width + ctx.measureText(address()).width + 40 <= INNER;
  ctx.fillStyle = p.muted;
  ctx.fillText(tagline, PAD, oneLine ? bottom - 30 : bottom - 46);
  ctx.fillStyle = p.accent;
  if (oneLine) {
    ctx.textAlign = "right";
    ctx.fillText(address(), WIDTH - PAD, bottom - 30);
    ctx.textAlign = "left";
  } else {
    // A longer tagline (some languages) gets its own line, with the address under it
    ctx.fillText(address(), PAD, bottom - 2);
  }
}

const TOPIC = 72;
function drawTopic(ctx, p, topic, y) {
  ctx.font = `600 34px ${SANS}`;
  const label = t("share.topicPill", { topic });
  const w = Math.min(INNER, ctx.measureText(label).width + 64);
  ctx.fillStyle = withAlpha(p.accent, 0.14);
  ctx.strokeStyle = withAlpha(p.accent, 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(PAD, y, w, TOPIC, TOPIC / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = p.text;
  ctx.textBaseline = "middle";
  ctx.fillText(label, PAD + 32, y + TOPIC / 2 + 2, INNER - 64);
  ctx.textBaseline = "alphabetic";
}

/** Draws lines of text from `y` and returns where they end. */
function drawLines(ctx, lines, y, lineHeight) {
  for (const line of lines) {
    y += lineHeight;
    ctx.fillText(line, PAD, y - lineHeight * 0.2);
  }
  return y;
}

/** "38m of focused practice" on one line, in a box 64px high */
function drawWorkLine(ctx, p, s, y) {
  ctx.fillStyle = p.accent;
  ctx.font = `700 60px ${MONO}`;
  const time = duration(s.work);
  ctx.fillText(time, PAD, y + 52);
  const x = PAD + ctx.measureText(time).width + 22;
  ctx.fillStyle = p.muted;
  ctx.font = `500 36px ${SANS}`;
  ctx.fillText(t("share.focused"), x, y + 52);
}

/** Headline, work time, counts, topic; centred */
function drawSummary(ctx, p, s, top, bottom) {
  const LINE = 92;
  const GAP = 64;
  const BOX = 196;
  ctx.font = `700 80px ${SANS}`;
  const lines = wrap(ctx, headline(s), INNER);
  const blockH = lines.length * LINE + GAP + 210 + (s.done ? GAP + BOX : 0) + (s.topic ? GAP + TOPIC : 0);
  let y = top + Math.max(0, (bottom - top - blockH) / 2);

  ctx.fillStyle = p.text;
  y = drawLines(ctx, lines, y, LINE);

  y += GAP;
  ctx.fillStyle = p.accent;
  ctx.font = `700 160px ${MONO}`;
  ctx.fillText(duration(s.work), PAD, y + 130);
  ctx.fillStyle = p.muted;
  ctx.font = `500 38px ${SANS}`;
  ctx.fillText(t("share.focused"), PAD, y + 196);
  y += 210;

  if (s.done) {
    y += GAP;
    const gap = 24;
    const boxW = (INNER - gap * 2) / 3;
    const items = [
      [t("log.problems"), s.done],
      [t("log.solved"), s.solved],
      [t("log.withSolution"), s.withSolution],
    ];
    items.forEach(([label, value], i) => {
      const x = PAD + i * (boxW + gap);
      ctx.fillStyle = p.surface;
      ctx.strokeStyle = p.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, BOX, 28);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = i === 1 ? p.accent : p.text;
      ctx.font = `700 76px ${MONO}`;
      ctx.fillText(String(value), x + 36, y + 106);
      ctx.fillStyle = p.muted;
      ctx.font = `500 30px ${SANS}`;
      ctx.fillText(label, x + 36, y + 158);
    });
    y += BOX;
  }

  if (s.topic) drawTopic(ctx, p, s.topic, y + GAP);
}

/**
 * The rows of the problems card: every problem, under the name of its set once sets are used. If
 * they don't fit in `room`, the rows go to one line each; if they still don't, they're cut at a
 * problem, leaving a row to say how many more there are.
 */
function problemsLayout(s, room, size) {
  const { row, head, space } = size;
  const items = s.sets.length
    ? s.sets.flatMap((set, i) => [
        { head: set, h: head + (i ? space : 0), space: i ? space : 0 },
        ...set.problems.map((problem) => ({ problem, h: row })),
      ])
    : s.problems.map((problem) => ({ problem, h: row }));
  const total = items.reduce((sum, item) => sum + item.h, 0);
  if (total <= room) return { shown: items, more: 0, height: total };
  const shown = [];
  let height = row; // the "+N more" row
  for (const item of items) {
    if (height + item.h > room) break;
    shown.push(item);
    height += item.h;
  }
  while (shown.at(-1)?.head) height -= shown.pop().h; // a set's name with none of its problems under it
  const more = s.problems.length - shown.filter((item) => item.problem).length;
  return { shown, more, height };
}

const FULL = { row: 104, head: 84, space: 36 };
const COMPACT = { row: 66, head: 76, space: 28, compact: true };

/** Headline, work time, topic, then every problem with its result and time, by set if there are sets */
function drawProblems(ctx, p, s, top, bottom) {
  const LINE = 84;
  const GAP = 44;
  ctx.font = `700 70px ${SANS}`;
  const lines = wrap(ctx, headline(s), INNER);
  const headH = lines.length * LINE + GAP + 64 + (s.topic ? GAP + TOPIC : 0) + GAP;
  const room = bottom - top - headH;
  let size = FULL;
  let layout = problemsLayout(s, room, size);
  if (layout.more) {
    size = COMPACT;
    layout = problemsLayout(s, room, size);
  }
  const { shown, more, height } = layout;
  let y = top + Math.max(0, (bottom - top - headH - height) / 2);

  ctx.fillStyle = p.text;
  y = drawLines(ctx, lines, y, LINE) + GAP;
  drawWorkLine(ctx, p, s, y);
  y += 64;
  if (s.topic) {
    drawTopic(ctx, p, s.topic, y + GAP);
    y += GAP + TOPIC;
  }
  y += GAP;

  for (const item of shown) {
    if (item.head) drawSetHead(ctx, p, item.head, y + item.space, item.h - item.space);
    else (size.compact ? drawProblemLine : drawProblemRow)(ctx, p, item.problem, y);
    y += item.h;
  }
  if (more) drawMore(ctx, p, more, y, size.compact ? 46 : 60);
}

/** A problem on two lines: its name and time, and its result under them */
function drawProblemRow(ctx, p, problem, y) {
  ctx.fillStyle = p.line;
  ctx.fillRect(PAD, y, INNER, 2);
  ctx.textAlign = "right";
  ctx.fillStyle = p.text;
  ctx.font = `700 42px ${MONO}`;
  ctx.fillText(problem.time, WIDTH - PAD, y + 66);
  const timeW = ctx.measureText(problem.time).width;
  ctx.textAlign = "left";
  ctx.font = `600 40px ${SANS}`;
  ctx.fillText(fit(ctx, problem.name, INNER - timeW - 40), PAD, y + 50);
  ctx.fillStyle = problem.solved ? p.accent : p.muted;
  ctx.font = `500 30px ${SANS}`;
  ctx.fillText(problem.result, PAD, y + 88);
}

/** A problem on one line, when there are too many for two: name, then result and time on the right */
function drawProblemLine(ctx, p, problem, y) {
  const base = y + 45;
  ctx.fillStyle = p.line;
  ctx.fillRect(PAD, y, INNER, 2);
  ctx.textAlign = "right";
  ctx.fillStyle = p.text;
  ctx.font = `700 36px ${MONO}`;
  ctx.fillText(problem.time, WIDTH - PAD, base);
  const timeW = ctx.measureText(problem.time).width;
  ctx.fillStyle = problem.solved ? p.accent : p.muted;
  ctx.font = `500 28px ${SANS}`;
  ctx.fillText(problem.result, WIDTH - PAD - timeW - 28, base);
  const resultW = ctx.measureText(problem.result).width;
  ctx.textAlign = "left";
  ctx.fillStyle = p.text;
  ctx.font = `600 34px ${SANS}`;
  ctx.fillText(fit(ctx, problem.name, INNER - timeW - resultW - 28 - 40), PAD, base);
}

/** A set's name, then how many problems it has and how long they took, on one line `h` high */
function drawSetHead(ctx, p, set, y, h) {
  const base = y + h - 26;
  const note = `${set.note} · ${set.time}`;
  ctx.textAlign = "right";
  ctx.fillStyle = p.muted;
  ctx.font = `500 30px ${SANS}`;
  ctx.fillText(note, WIDTH - PAD, base);
  const noteW = ctx.measureText(note).width;
  ctx.textAlign = "left";
  ctx.fillStyle = set.other ? p.muted : p.accent;
  ctx.font = `700 40px ${SANS}`;
  ctx.fillText(fit(ctx, set.name, INNER - noteW - 40), PAD, base);
}

/** Headline, work time, topic, a bar of the work and rest blocks to scale, then the blocks in order */
function drawTimeline(ctx, p, s, top, bottom) {
  const LINE = 66;
  const GAP = 30;
  const BAR = 40;
  const ROW = 62;
  ctx.font = `700 54px ${SANS}`;
  const lines = wrap(ctx, headline(s), INNER);
  const headH = lines.length * LINE + GAP + 64 + (s.topic ? GAP + TOPIC : 0) + GAP + BAR + GAP;
  const { shown, more } = fitRows(s.blocks, Math.floor((bottom - top - headH) / ROW));
  const blockH = headH + (shown.length + (more ? 1 : 0)) * ROW;
  let y = top + Math.max(0, (bottom - top - blockH) / 2);

  ctx.fillStyle = p.text;
  y = drawLines(ctx, lines, y, LINE) + GAP;
  drawWorkLine(ctx, p, s, y);
  y += 64;
  if (s.topic) {
    drawTopic(ctx, p, s.topic, y + GAP);
    y += GAP + TOPIC;
  }
  y += GAP;

  const colour = (block) => (block.rest ? p.rest : p.accent);
  const total = s.blocks.reduce((sum, b) => sum + b.ms, 0) || 1;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(PAD, y, INNER, BAR, BAR / 2);
  ctx.clip();
  let x = PAD;
  s.blocks.forEach((b) => {
    const w = (b.ms / total) * INNER;
    ctx.fillStyle = colour(b);
    ctx.fillRect(x, y, w, BAR);
    ctx.fillStyle = p.bg; // a gap between blocks
    if (x > PAD) ctx.fillRect(x - 2, y, 4, BAR);
    x += w;
  });
  ctx.restore();
  y += BAR + GAP;

  for (const b of shown) {
    const base = y + 42;
    ctx.fillStyle = colour(b);
    ctx.beginPath();
    ctx.roundRect(PAD, base - 22, 20, 20, 6);
    ctx.fill();
    ctx.font = `600 34px ${SANS}`;
    ctx.fillStyle = p.text;
    ctx.fillText(b.label, PAD + 40, base);
    const labelW = ctx.measureText(b.label).width;
    ctx.textAlign = "right";
    ctx.font = `700 34px ${MONO}`;
    ctx.fillText(b.time, WIDTH - PAD, base);
    const timeW = ctx.measureText(b.time).width;
    ctx.textAlign = "left";
    ctx.fillStyle = p.muted;
    ctx.font = `500 30px ${SANS}`;
    ctx.fillText(fit(ctx, b.note, INNER - 40 - labelW - timeW - 56), PAD + 40 + labelW + 24, base);
    y += ROW;
  }
  if (more) drawMore(ctx, p, more, y, 42);
}

/** One thought: a headline, the timer, and what Unstuck is; centred */
function drawPitch(ctx, p, top, bottom) {
  const LINE = 116;
  const SUB = 64;
  const GAP = 84;
  const RADIUS = 190;
  // The texts have their own line breaks; a line that's still too long is wrapped
  const lines = (key) =>
    t(key)
      .split("\n")
      .flatMap((line) => wrap(ctx, line, INNER));
  const titleFont = `700 98px ${SANS}`;
  const aboutFont = `500 46px ${SANS}`;
  ctx.font = titleFont;
  const title = lines("invite.imageTitle");
  ctx.font = aboutFont;
  const about = lines("invite.imageAbout");
  const blockH = title.length * LINE + GAP + RADIUS * 2 + GAP + about.length * SUB;
  let y = top + Math.max(0, (bottom - top - blockH) / 2);

  ctx.fillStyle = p.text;
  ctx.font = titleFont;
  y = drawLines(ctx, title, y, LINE) + GAP;
  drawRing(ctx, p, PAD + RADIUS + 10, y + RADIUS, RADIUS);
  y += RADIUS * 2 + GAP;
  ctx.fillStyle = p.text;
  ctx.font = aboutFont;
  drawLines(ctx, about, y, SUB);
}

/** The timer as in the app, with a quarter of round 1 gone */
function drawRing(ctx, p, x, y, radius) {
  const ring = (colour, part) => {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, radius, -Math.PI / 2, Math.PI * (2 * part - 0.5));
    ctx.stroke();
  };
  ctx.lineWidth = 20;
  ctx.lineCap = "round";
  ring(p.line, 1);
  ring(p.accent, 0.75);
  ctx.textAlign = "center";
  ctx.fillStyle = p.text;
  ctx.font = `700 98px ${MONO}`;
  ctx.fillText(mmss(DEFAULT_ROUND_MIN[0] * 60000 * 0.75), x, y + 22);
  ctx.fillStyle = p.accent;
  ctx.font = `500 36px ${SANS}`;
  ctx.fillText(t("phase.round", { round: 1, ext: "" }), x, y + 84);
  ctx.textAlign = "left";
}

function drawMore(ctx, p, count, y, baseline) {
  ctx.fillStyle = p.muted;
  ctx.font = `500 32px ${SANS}`;
  ctx.fillText(t("share.more", { count }), PAD, y + baseline);
}
