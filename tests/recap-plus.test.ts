import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import { locales } from "../lib/i18n.ts"
import { maskEmail, normalizeEmail } from "../lib/plus-db.ts"
import { signPlusToken, verifyPlusToken } from "../lib/plus-token.ts"
import { decodePlusTokenMeta } from "../lib/recap-plus-client.ts"
import { getRecapPlusCopy } from "../lib/recap-plus-i18n.ts"

test("Plus token signs, verifies, includes email/expiry, and rejects expired tokens", async () => {
  const futureExp = Math.floor(Date.now() / 1000) + 3600
  const token = await signPlusToken({
    sid: "pbplus-youtube-test-123",
    email: "alice@example.com",
    expiresAt: futureExp,
  })

  const verified = await verifyPlusToken(token)
  assert.ok(verified)
  assert.equal(verified.sid, "pbplus-youtube-test-123")
  assert.equal(verified.email, "alice@example.com")
  assert.equal(verified.exp, futureExp)

  const clientMeta = decodePlusTokenMeta(token)
  assert.ok(clientMeta)
  assert.equal(clientMeta.maskedEmail, "al***@example.com")
  assert.equal(clientMeta.expiresAt, futureExp)

  const expiredToken = await signPlusToken({
    sid: "pbplus-youtube-expired",
    expiresAt: Math.floor(Date.now() / 1000) - 10,
  })
  assert.equal(await verifyPlusToken(expiredToken), null)
  assert.equal(decodePlusTokenMeta(expiredToken), null)
})

test("Email normalization and masking behave consistently", () => {
  assert.equal(normalizeEmail("  User@Example.COM "), "user@example.com")
  assert.equal(maskEmail("ashing@gmail.com"), "as***@gmail.com")
  assert.equal(maskEmail("a@b.co"), "a***@b.co")
})

test("All 5 locales have complete Recap Plus copy without leaking self-hosting pitch or exact AI caps", () => {
  for (const locale of locales) {
    const copy = getRecapPlusCopy(locale)
    assert.equal(copy.perks.length, 4)
    assert.ok(copy.pricingSection.freeItems.length >= 4)
    assert.ok(copy.pricingSection.plusItems.length >= 4)
    assert.ok(copy.modal.checkoutCta.length > 0)
    assert.ok(copy.modal.verifyCodeCta.length > 0)
    assert.doesNotMatch(copy.video.silentBadge, /\bSilent MP4\b/)
    assert.doesNotMatch(copy.modal.fairUseNote, /15\/|100\/|15回/)
    assert.doesNotMatch(copy.modal.eyebrow, /1-YEAR|1-JAHRES|1 AN|1 AÑO|1年間/i)
  }
})

test("Ko-fi is removed, Feishu webhook is never hardcoded, and legal pages hide internal infra details", () => {
  const socialShare = readFileSync(new URL("../components/dashboard/social-share.tsx", import.meta.url), "utf8")
  const spotifyDashboard = readFileSync(new URL("../components/spotify/spotify-dashboard.tsx", import.meta.url), "utf8")
  const feishuNotify = readFileSync(new URL("../lib/feishu-notify.ts", import.meta.url), "utf8")
  const privacy = readFileSync(new URL("../app/(en)/privacy/page.tsx", import.meta.url), "utf8")
  const terms = readFileSync(new URL("../app/(en)/terms/page.tsx", import.meta.url), "utf8")

  assert.doesNotMatch(socialShare, /ko-fi/i)
  assert.doesNotMatch(spotifyDashboard, /ko-fi/i)
  assert.doesNotMatch(feishuNotify, /open\.feishu\.cn\/open-apis\/bot\/v2\/hook\//)
  assert.doesNotMatch(privacy, /\b(D1|IndexedDB|Cloudflare)\b/i)
  assert.doesNotMatch(terms, /\b(D1|IndexedDB|Cloudflare)\b/i)
  assert.match(terms, /30-Day Pass/)
  assert.match(terms, /no recurring subscription/i)
})
