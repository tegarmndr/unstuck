// "Share Unstuck", a popup to tell someone about the app. The platforms are ordinary links that carry
// the text: nothing is loaded from them, and nothing is sent until one is pressed.

import { drawInvite } from "./cards.js";
import { APP_URL } from "./config.js";
import { $ } from "./format.js";
import { onLanguageChange, t } from "./i18n.js";

const address = encodeURIComponent(APP_URL);

/** Facebook and LinkedIn only take the address, and show the link preview with it. */
const PLATFORMS = {
  WhatsApp: (text) => `https://wa.me/?text=${text}%0A${address}`,
  Telegram: (text) => `https://t.me/share/url?url=${address}&text=${text}`,
  X: (text) => `https://x.com/intent/post?text=${text}&url=${address}`,
  Threads: (text) => `https://www.threads.com/intent/post?text=${text}%0A${address}`,
  Facebook: () => `https://www.facebook.com/sharer/sharer.php?u=${address}`,
  LinkedIn: () => `https://www.linkedin.com/sharing/share-offsite/?url=${address}`,
};

/** [name, link] for each platform, in the current language. */
export const platformLinks = () =>
  Object.entries(PLATFORMS).map(([name, link]) => [name, link(encodeURIComponent(t("invite.text")))]);

const render = () =>
  ($("invitePlatforms").innerHTML = platformLinks()
    // In a new tab, so a running timer isn't interrupted
    .map(
      ([name, link]) =>
        `<a class="chip" href="${link.replaceAll("&", "&amp;")}" target="_blank" rel="noopener noreferrer">${name}</a>`,
    )
    .join(""));

const status = (key) => ($("inviteStatus").textContent = key ? t(key) : "");

/** The story, drawn when the popup opens: in the current language and colours, and ready when a button is pressed. */
let image = null;
let imageUrl = "";
const canShareFiles = () =>
  navigator.canShare?.({ files: [new File([], "unstuck-invite.png", { type: "image/png" })] }) ?? false;

async function drawStory() {
  image = drawInvite();
  const drawing = image;
  try {
    const url = URL.createObjectURL(await drawing);
    if (image !== drawing) return URL.revokeObjectURL(url); // opened again in the meantime
    URL.revokeObjectURL(imageUrl);
    $("inviteImage").src = imageUrl = url;
  } catch {
    status("invite.imageFailed");
  }
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    status("share.copied");
  } catch {
    status("invite.copyFailed");
  }
}

/** Keyed by the buttons' data-action. */
export const inviteActions = {
  copyInvite: () => copy(`${t("invite.text")}\n${APP_URL}`),
  /** Just the address, to put next to the image */
  copyInviteLink: () => copy(APP_URL),
  async shareInvite() {
    try {
      await navigator.share({ title: "Unstuck", text: t("invite.text"), url: APP_URL });
    } catch (e) {
      if (e.name !== "AbortError") status("invite.shareFailed");
    }
  },
  async downloadInvite() {
    try {
      const url = URL.createObjectURL(await image);
      Object.assign(document.createElement("a"), { href: url, download: "unstuck-invite.png" }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status("share.saved");
    } catch {
      status("invite.imageFailed");
    }
  },
  async shareInviteImage() {
    try {
      await navigator.share({ files: [new File([await image], "unstuck-invite.png", { type: "image/png" })] });
    } catch (e) {
      if (e.name !== "AbortError") status("invite.imageShareFailed");
    }
  },
};

export function renderInvite(open) {
  const dialog = $("invite");
  if (open === dialog.open) return;
  if (!open) {
    dialog.close();
    return;
  }
  status("");
  drawStory();
  dialog.showModal();
}

/** "Other apps" and the image's Share button only appear where the browser has a share sheet that takes them. */
export function initInvite() {
  $("inviteMore").hidden = !("share" in navigator);
  $("inviteImageShare").hidden = !canShareFiles();
  $("inviteAddress").textContent = APP_URL;
  render();
  onLanguageChange(() => {
    render();
    status("");
  });
}
