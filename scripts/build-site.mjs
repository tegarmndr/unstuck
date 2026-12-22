#!/usr/bin/env node
// Builds the site for GitHub Pages with cache-busted asset URLs.
//
// GitHub Pages lets browsers cache every file for 10 minutes. After a deploy, a browser can then pair
// the new index.html with an old CSS or JS file. This copies the app into an output folder and appends
// ?v=<hash of the file's contents> to every reference to a CSS, JS, font or image file, so a new
// index.html always loads the files that belong to it. JS modules import each other with plain relative
// paths; an import map in index.html points each of them at its versioned URL.
//
// The repo itself stays free of version numbers; this only runs when deploying.
//
// Usage: npm run build   (builds into _site), or node scripts/build-site.mjs <output dir>

import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const FILES = ["index.html", "favicon.svg", "link-preview.jpg", "LICENSE.md"];
const DIRS = ["css", "fonts", "js"];

function fail(message) {
  console.error(`build-site: ${message}`);
  process.exit(1);
}

if (process.argv.length !== 3) fail("usage: node scripts/build-site.mjs <output dir>");
const out = resolve(process.argv[2]);

const file = (rel) => join(out, rel);
const digest = (rel) =>
  createHash("sha256")
    .update(readFileSync(file(rel)))
    .digest("hex")
    .slice(0, 10);
const v = (rel) => `${rel}?v=${digest(rel)}`;
const sorted = (dir, ending) =>
  readdirSync(file(dir))
    .filter((name) => name.endsWith(ending))
    .sort();

/** Replaces the one place `old` appears in the file, and fails if it isn't exactly one. */
function replace(rel, old, next) {
  const text = readFileSync(file(rel), "utf8");
  const count = text.split(old).length - 1;
  if (count !== 1) fail(`expected exactly one ${JSON.stringify(old)} in ${rel}, found ${count}`);
  writeFileSync(
    file(rel),
    text.replace(old, () => next),
  );
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const name of FILES) cpSync(join(ROOT, name), file(name), { preserveTimestamps: true });
for (const name of DIRS) cpSync(join(ROOT, name), file(name), { recursive: true, preserveTimestamps: true });

// Files referenced from other assets: stamp the referenced file first, then its referrer, so each hash
// covers the final contents.
for (const font of sorted("fonts", ".woff2")) {
  replace("css/tokens.css", `url("../fonts/${font}")`, `url("../${v(`fonts/${font}`)}")`);
}
replace("css/mini.css", '@import url("tokens.css");', `@import url("${v("css/tokens.css").slice(4)}");`);
replace("js/mini.js", 'new URL("css/mini.css",', `new URL("${v("css/mini.css")}",`);
replace("js/cards.js", 'logo.src = "favicon.svg";', `logo.src = "${v("favicon.svg")}";`);

// Every JS module, mapped to its versioned URL. Keys are resolved against the page, so
// `import "./config.js"` inside js/ matches "./js/config.js" here.
const modules = sorted("js", ".js").map((name) => `js/${name}`);
const importMap = { imports: Object.fromEntries(modules.map((m) => [`./${m}`, `./${v(m)}`])) };

const index = "index.html";
for (const rel of ["css/tokens.css", "css/app.css"]) {
  replace(index, `<link rel="stylesheet" href="${rel}">`, `<link rel="stylesheet" href="${v(rel)}">`);
}
replace(
  index,
  '<link rel="preload" href="css/mini.css" as="style">',
  `<link rel="preload" href="${v("css/mini.css")}" as="style">`,
);
replace(
  index,
  '<link rel="icon" type="image/svg+xml" href="favicon.svg">',
  `<link rel="icon" type="image/svg+xml" href="${v("favicon.svg")}">`,
);
// A new image gets a new address, so apps that kept the old one fetch it again
replace(index, 'unstuck/link-preview.jpg">', `unstuck/${v("link-preview.jpg")}">`);
// Every <img src="favicon.svg"> (header logo, language dialog)
const page = readFileSync(file(index), "utf8");
if (!page.includes('src="favicon.svg"')) fail('expected at least one img with src="favicon.svg" in index.html');
writeFileSync(file(index), page.replaceAll('src="favicon.svg"', `src="${v("favicon.svg")}"`));
replace(
  index,
  '<script type="module" src="js/main.js"></script>',
  `<script type="module" src="${v("js/main.js")}"></script>`,
);
// The import map has to come before any module script.
const mapTag = `<script type="importmap">\n${JSON.stringify(importMap, null, 2)}\n</script>\n`;
["fonts/inter-latin.woff2", "fonts/jetbrains-mono-latin.woff2"].forEach((font, i) => {
  replace(index, `<link rel="preload" href="${font}"`, `${i ? "" : mapTag}<link rel="preload" href="${v(font)}"`);
});

const leftovers = [
  ...readFileSync(file(index), "utf8").matchAll(/(?:href|src)="((?:css|fonts|js)\/[^"?]+|favicon\.svg)"/g),
].map((m) => m[1]);
if (leftovers.length) fail(`unversioned references left in index.html: ${leftovers.join(", ")}`);
console.log(`build-site: ${modules.length} modules and their assets stamped into ${out}`);
