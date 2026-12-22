import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { freshPage, pass } from "./helpers/browser.js";
import { drawn } from "./helpers/canvas.js";

const { APP_URL } = await import("../js/config.js");
const { setLanguage, t } = await import("../js/i18n.js");
const { initInvite, inviteActions, platformLinks, renderInvite } = await import("../js/invite.js");

const $ = (id) => document.getElementById(id);
const status = () => $("inviteStatus").textContent;

/** Lets the image finish drawing. */
const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve));
};

/** The browser's share sheet and clipboard; each call is kept. */
let shared;
let copied;
function browserCan({ share = true, shareFiles = true, copy = true } = {}) {
  const define = (name, value) => Object.defineProperty(navigator, name, { value, configurable: true, writable: true });
  if (share) define("share", async (data) => shared.push(data));
  if (shareFiles) define("canShare", (data) => !!data.files);
  define("clipboard", {
    writeText: async (text) => {
      if (!copy) throw new Error("Not allowed");
      copied.push(text);
    },
  });
}

/** Image addresses as the browser hands them out, and the ones let go of. */
let urls;
function trackUrls(t) {
  urls = { made: 0, revoked: [] };
  t.mock.method(URL, "createObjectURL", (blob) => {
    if (!blob) throw new TypeError("Not an image");
    return `blob:invite-${++urls.made}`;
  });
  t.mock.method(URL, "revokeObjectURL", (url) => urls.revoked.push(url));
}

beforeEach(() => {
  freshPage();
  setLanguage("en", { remember: false });
  shared = [];
  copied = [];
});

afterEach(() => {
  for (const name of ["share", "canShare", "clipboard"]) delete navigator[name];
  if ($("invite").open) $("invite").close();
});

test("every platform link carries the app's address, and the text where the platform takes one", () => {
  const addressOnly = ["Facebook", "LinkedIn"];
  for (const [name, link] of platformLinks()) {
    const url = new URL(link);
    const sent = [...url.searchParams.values()].join("\n");
    assert.equal(url.protocol, "https:", name);
    assert.ok(sent.includes(APP_URL), name);
    assert.equal(sent.includes(t("invite.text")), !addressOnly.includes(name), name);
  }
});

test("the popup shows the address and a link for each platform, opening in a new tab", () => {
  initInvite();
  assert.equal($("inviteAddress").textContent, APP_URL);
  const links = [...$("invitePlatforms").querySelectorAll("a")];
  assert.deepEqual(
    links.map((a) => a.textContent),
    ["WhatsApp", "Telegram", "X", "Threads", "Facebook", "LinkedIn"],
  );
  assert.deepEqual(
    links.map((a) => a.href),
    platformLinks().map(([, link]) => link),
  );
  assert.ok(links.every((a) => a.target === "_blank" && a.rel === "noopener noreferrer"));
});

test("the links follow the page's language, and a change clears what the popup last said", async () => {
  browserCan({ copy: false });
  initInvite();
  await inviteActions.copyInvite();
  assert.notEqual(status(), "");
  setLanguage("id", { remember: false });
  assert.equal(status(), "");
  const whatsapp = new URL($("invitePlatforms").querySelector("a").href);
  assert.ok(whatsapp.searchParams.get("text").startsWith(t("invite.text")));
  assert.ok(t("invite.text").startsWith("Suka kelamaan"));
});

test("Other apps and the image's Share button only show where the share sheet takes them", () => {
  initInvite();
  assert.deepEqual([$("inviteMore").hidden, $("inviteImageShare").hidden], [true, true]);
  browserCan({ shareFiles: false });
  initInvite();
  assert.deepEqual([$("inviteMore").hidden, $("inviteImageShare").hidden], [false, true]);
  browserCan();
  initInvite();
  assert.deepEqual([$("inviteMore").hidden, $("inviteImageShare").hidden], [false, false]);
});

test("opening the popup draws the story and shows it; the one before is let go of", async (t) => {
  trackUrls(t);
  renderInvite(true);
  assert.equal($("invite").open, true);
  await settle();
  assert.equal($("inviteImage").getAttribute("src"), "blob:invite-1");
  assert.equal(drawn.height, 1920);
  renderInvite(true); // already open: nothing new
  renderInvite(false);
  assert.equal($("invite").open, false);
  renderInvite(true);
  await settle();
  assert.equal($("inviteImage").getAttribute("src"), "blob:invite-2");
  assert.ok(urls.revoked.includes("blob:invite-1"));
});

test("a story finished after the popup was opened again is let go of, not shown", async (t) => {
  trackUrls(t);
  renderInvite(true);
  renderInvite(false);
  renderInvite(true);
  await settle();
  assert.equal($("inviteImage").getAttribute("src"), "blob:invite-2");
  assert.ok(urls.revoked.includes("blob:invite-1"));
});

test("a story that can't be drawn says so, and so does downloading it", async (t) => {
  trackUrls(t);
  drawn.fail = true;
  renderInvite(true);
  await settle();
  assert.equal(status(), "Couldn't make the image here. Try Copy text and link.");
  renderInvite(false);
  await inviteActions.downloadInvite();
  assert.equal(status(), "Couldn't make the image here. Try Copy text and link.");
  drawn.fail = false;
});

test("Copy puts the text and the address on the clipboard; the link button just the address", async () => {
  browserCan();
  await inviteActions.copyInvite();
  await inviteActions.copyInviteLink();
  assert.deepEqual(copied, [`${t("invite.text")}\n${APP_URL}`, APP_URL]);
  assert.equal(status(), "Copied. Paste it anywhere.");
});

test("when the browser won't copy, the popup says to copy the text by hand", async () => {
  browserCan({ copy: false });
  await inviteActions.copyInvite();
  assert.equal(status(), "Couldn't copy here. Select the text above and copy it yourself.");
});

test("Other apps hands the text and the address to the share sheet", async () => {
  browserCan();
  await inviteActions.shareInvite();
  assert.deepEqual(shared, [{ title: "Unstuck", text: t("invite.text"), url: APP_URL }]);
});

test("closing a share sheet says nothing, and a share that fails says what to try", async () => {
  browserCan();
  const fail = (name) => async () => {
    throw new DOMException("No", name);
  };
  navigator.share = fail("AbortError");
  await inviteActions.shareInvite();
  await inviteActions.shareInviteImage();
  assert.equal(status(), "");
  navigator.share = fail("NotAllowedError");
  await inviteActions.shareInvite();
  assert.equal(status(), "Sharing isn't available here. Try Copy text and link.");
  await inviteActions.shareInviteImage();
  assert.equal(status(), "Sharing isn't available here. Try Download image.");
});

test("the story is downloaded and shared as unstuck-invite.png", async (t) => {
  trackUrls(t);
  browserCan();
  const saved = [];
  t.mock.method(HTMLAnchorElement.prototype, "click", function () {
    saved.push([this.download, this.href]);
  });
  renderInvite(true);
  await settle();
  await inviteActions.downloadInvite();
  assert.deepEqual(saved, [["unstuck-invite.png", "blob:invite-2"]]);
  assert.equal(status(), "Image saved.");
  pass(1.1 / 60);
  assert.ok(urls.revoked.includes("blob:invite-2"));

  await inviteActions.shareInviteImage();
  const [file] = shared[0].files;
  assert.deepEqual([file.name, file.type], ["unstuck-invite.png", "image/png"]);
});
