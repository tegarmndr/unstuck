import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/browser.js";

const { APP_URL } = await import("../js/config.js");
const { t } = await import("../js/i18n.js");
const { platformLinks } = await import("../js/invite.js");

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
