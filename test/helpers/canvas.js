// A canvas for the share images: @napi-rs/canvas, with the app's own fonts, so text is measured as in
// a browser and long names are cut where they would be. Import it after browser.js. happy-dom has no
// canvas of its own and doesn't resolve the colours in tokens.css, so the default colours are read
// from that file here. How the images look still needs a real browser.

import { readdirSync, readFileSync } from "node:fs";
import { Image as CanvasImage, createCanvas, GlobalFonts } from "@napi-rs/canvas";

const fonts = new URL("../../fonts/", import.meta.url);
for (const file of readdirSync(fonts).filter((f) => f.endsWith(".woff2"))) {
  GlobalFonts.registerFromPath(new URL(file, fonts).pathname, file.startsWith("inter") ? "Inter" : "JetBrains Mono");
}

/**
 * What the last image put on its canvas: its size, each piece of text with where it went and in what
 * font, and each picture. Set `fail` to have the next image fail to encode, and `noLogo` to have the
 * logo fail to load.
 */
export const drawn = { width: 0, height: 0, texts: [], images: [], fail: false, noLogo: false };

/** The texts drawn so far, in order. */
export const textsDrawn = () => drawn.texts.map((d) => d.text);

/** A canvas element as far as cards.js uses one. */
function canvasElement() {
  let canvas = null;
  return {
    width: 300,
    height: 150,
    getContext() {
      canvas = createCanvas(this.width, this.height);
      Object.assign(drawn, { width: this.width, height: this.height, texts: [], images: [] });
      const ctx = canvas.getContext("2d");
      const drawImage = ctx.drawImage.bind(ctx);
      ctx.drawImage = (image, x, y, w, h) => {
        drawn.images.push({ src: image.src, x, y, w, h });
        drawImage(image, x, y, w, h);
      };
      const fillText = ctx.fillText.bind(ctx);
      ctx.fillText = (text, x, y, maxWidth) => {
        drawn.texts.push({ text, x, y, font: ctx.font, align: ctx.textAlign });
        fillText(text, x, y, maxWidth);
      };
      return ctx;
    },
    toBlob(done, type) {
      done(drawn.fail ? null : new Blob([canvas.toBuffer("image/png")], { type }));
    },
  };
}

// Pictures load from the repo, as the page's do from the site: `new Image()` with a path as its src
const repo = new URL("../../", import.meta.url);
const canvasSrc = Object.getOwnPropertyDescriptor(CanvasImage.prototype, "src");
window.Image = function Image() {
  const image = new CanvasImage();
  let path = "";
  Object.defineProperty(image, "src", {
    get: () => path,
    set(value) {
      path = value;
      if (!drawn.noLogo) canvasSrc.set.call(image, readFileSync(new URL(value, repo)));
    },
  });
  image.decode = async () => {
    if (!image.complete || !image.naturalWidth) throw new DOMException("The image can't be decoded", "EncodingError");
  };
  return image;
};

// The default (violet) colours, light and dark, as `--name: light-dark(#light, #dark)` in tokens.css
const tokens = {};
const css = readFileSync(new URL("../../css/tokens.css", import.meta.url), "utf8");
for (const [, name, light, dark] of css.matchAll(/--([\w-]+): light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)/g)) {
  tokens[name] ??= [light, dark];
}
const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
const computedStyle = window.getComputedStyle.bind(window);
window.getComputedStyle = (el, ...rest) => {
  const token = tokens[/^var\(--([\w-]+)\)$/.exec(el.style?.color ?? "")?.[1]];
  if (!token) return computedStyle(el, ...rest);
  return { color: rgb(token[document.documentElement.dataset.theme === "light" ? 0 : 1]) };
};

const createElement = document.createElement.bind(document);
document.createElement = (tag, options) => (tag === "canvas" ? canvasElement() : createElement(tag, options));
Object.defineProperty(document, "fonts", { value: { load: async () => [] }, configurable: true });

/** The size of a PNG, read from its header. */
export async function pngSize(blob) {
  const bytes = new DataView(await blob.arrayBuffer());
  return [bytes.getUint32(16), bytes.getUint32(20)];
}
