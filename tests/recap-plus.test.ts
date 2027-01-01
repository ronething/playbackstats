import assert from "node:assert/strict"
import { createSign, generateKeyPairSync } from "node:crypto"
import { readFileSync } from "node:fs"
import test from "node:test"

import {
  flushAnalyticsQueue,
  getQueuedAnalyticsCount,
  resetAnalyticsQueue,
  trackEvent,
} from "../lib/analytics.ts"
import {
  extractAnywayCustomerEmail,
  isCheckoutSessionPaid,
  isRecapPlusOrderNo,
  isRecapPlusOrderTarget,
} from "../lib/anyway-server.ts"
import {
  buildGatewayAttributionMetadata,
  ORDER_ATTR_STORAGE_KEY,
  parseOrderAttrCookie,
  resolveOrderAttribution,
  sanitizeUtmCampaign,
  sanitizeUtmSource,
  serializeOrderAttrCookie,
} from "../lib/attribution.ts"
import type { D1DatabaseLike } from "../lib/cloudflare-env.ts"
import { buildFeishuOrderLines } from "../lib/feishu-notify.ts"
import { locales } from "../lib/i18n.ts"
import {
  consumeRateLimit,
  createPendingPass,
  markPassPaid,
  maskEmail,
  normalizeClientIp,
  normalizeEmail,
  type PlusPassRecord,
  releaseRateLimit,
} from "../lib/plus-db.ts"
import { signPlusToken, verifyPlusToken } from "../lib/plus-token.ts"
import {
  buildRoastPreviewCacheKey,
  classifyHttpRoastError,
  classifyRoastError,
  clearLocalSessionMeta,
  decodePlusTokenMeta,
  getLocalSessionMeta,
  saveLocalSessionMeta,
  PAID_ORDER_DEDUPE_PREFIX,
  requestPassRestoreCode,
  requestRoastFull,
  RoastRequestError,
  stripCheckoutCallbackParams,
  verifyPassRestoreCode,
  verifyRecapPlusCheckout,
} from "../lib/recap-plus-client.ts"
import { RECAP_PLUS_AMOUNT_CENTS, RECAP_PLUS_PRICE_LABEL } from "../lib/recap-plus-config.ts"
import { getRecapPlusCopy } from "../lib/recap-plus-i18n.ts"
import { isFreeShareCardConfig } from "../lib/share-card-canvas.ts"
import { createSampleSpotifyDataset, createSampleYoutubeSession } from "../lib/sample-datasets.ts"
import { analyzeSpotifyStreams } from "../lib/spotify-analysis.ts"
import { analyzeYoutubeDataset, DEFAULT_YOUTUBE_FILTERS } from "../lib/youtube-analysis.ts"
import { resolvePendingYoutubeSource } from "../lib/youtube-dataset-store.ts"
import {
  buildSpotifyVaultExternalUrl,
  buildVaultPreviewItems,
  buildYoutubeVaultExternalUrl,
  splitObscuredName,
} from "../lib/vault-preview.ts"
import {
  DEFAULT_WAFFO_STORE_ID,
  extractWaffoCustomerEmail,
  isWaffoOrderPaid,
  isWaffoPaymentRefunded,
  normalizeWaffoPrivateKey,
  parseDisplayAmountToCents,
  parseWaffoMetadata,
  verifyWaffoWebhookEvent,
  WaffoWebhookScopeError,
} from "../lib/waffo-server.ts"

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
  assert.equal(maskEmail("alice@example.com"), "al***@example.com")
  assert.equal(maskEmail("a@b.co"), "a***@b.co")
})

test("Client IP normalization collapses IPv6 addresses to /64 prefix", () => {
  assert.equal(normalizeClientIp("203.0.113.42"), "203.0.113.42")
  assert.equal(normalizeClientIp("::ffff:203.0.113.42"), "203.0.113.42")
  assert.equal(normalizeClientIp("2606:4700::1"), normalizeClientIp("2606:4700::6810:85e5"))
  assert.equal(
    normalizeClientIp("2001:db8:1:2:dead:beef:cafe:1"),
    normalizeClientIp("2001:0db8:0001:0002::9999"),
  )
})

test("Checkout session paid check rejects non-paid terminal states even when orderId exists", () => {
  assert.equal(isCheckoutSessionPaid({ id: "s1", status: "COMPLETED" }), true)
  assert.equal(isCheckoutSessionPaid({ id: "s2", status: "PAID" }), true)
  assert.equal(isCheckoutSessionPaid({ id: "s3", status: "REFUNDED", orderId: "ord_1" }), false)
  assert.equal(isCheckoutSessionPaid({ id: "s4", status: "EXPIRED", orderId: "ord_2" }), false)
  assert.equal(isCheckoutSessionPaid({ id: "s5", status: "PENDING", orderId: "ord_3" }), false)
})

test("Recap Plus order target check filters out non-Recap Plus orders", () => {
  assert.equal(isRecapPlusOrderNo("pbplus-youtube-00000000000000000000000000000001"), true)
  assert.equal(isRecapPlusOrderNo("10000000000000001"), false)

  assert.equal(isRecapPlusOrderTarget({ orderNo: "pbplus-spotify-abc12345" }), true)
  assert.equal(isRecapPlusOrderTarget({ orderNo: "10000000000000001", product: "recap_plus" }), false)
  assert.equal(isRecapPlusOrderTarget({ product: "recap_plus" }), true)
  assert.equal(isRecapPlusOrderTarget({ product: "starter_pack" }), false)
  assert.equal(isRecapPlusOrderTarget({ hasExistingPass: true }), true)
  assert.equal(isRecapPlusOrderTarget({}), false)
})

test("Anyway customer email extraction normalizes session/order/customer email variants", () => {
  assert.equal(extractAnywayCustomerEmail({ customerEmail: " Buyer@Example.com " }), "buyer@example.com")
  assert.equal(extractAnywayCustomerEmail({ customer_email: "alt@example.com" }), "alt@example.com")
  assert.equal(extractAnywayCustomerEmail({ customer: { email: "Nested@Example.com" } }), "nested@example.com")
  assert.equal(extractAnywayCustomerEmail({ metadata: { email: "meta@example.com" } }), "meta@example.com")
  assert.equal(extractAnywayCustomerEmail({}), undefined)
})

test("Roast preview cache key reflects platform, locale, period, and top items", () => {
  const base = {
    platform: "youtube" as const,
    locale: "en",
    periodLabel: "2026",
    totalEvents: 1200,
    uniqueCreators: 85,
    dailyAverage: 3.4,
    peakHourLabel: "11:00 PM",
    favoriteDay: "Saturday",
    longestStreak: 14,
    topCreators: [{ name: "Veritasium", metric: "90 plays" }],
    topRepeats: [{ title: "Speed of Light", plays: 12 }],
  }
  assert.equal(buildRoastPreviewCacheKey(base), buildRoastPreviewCacheKey({ ...base }))
  assert.notEqual(
    buildRoastPreviewCacheKey(base),
    buildRoastPreviewCacheKey({ ...base, periodLabel: "All time" }),
  )
})

test("releaseRateLimit refunds a consumed active bucket without going negative", async () => {
  const bucketKey = "test_roast_refund_bucket"
  const first = await consumeRateLimit(null, { bucketKey, limit: 1, windowSeconds: 60 })
  assert.equal(first.allowed, true)
  assert.equal(first.count, 1)

  await releaseRateLimit(null, bucketKey)
  await releaseRateLimit(null, bucketKey)

  const retry = await consumeRateLimit(null, { bucketKey, limit: 1, windowSeconds: 60 })
  assert.equal(retry.allowed, true)
  assert.equal(retry.count, 1)
})

test("Roast error classification distinguishes rate limits, upstream failures, timeouts, and network errors", () => {
  assert.equal(classifyHttpRoastError(429), "rate_limited")
  assert.equal(classifyHttpRoastError(400), "bad_request")
  assert.equal(classifyHttpRoastError(402), "unauthorized")
  assert.equal(classifyHttpRoastError(502), "upstream")

  assert.deepEqual(
    classifyRoastError(new RoastRequestError("Limit", { status: 429, errorKind: "rate_limited" })),
    { errorKind: "rate_limited", httpStatus: 429 },
  )
  assert.deepEqual(classifyRoastError(new DOMException("Aborted", "TimeoutError")), {
    errorKind: "timeout",
  })
  assert.deepEqual(classifyRoastError(new TypeError("Failed to fetch")), {
    errorKind: "network",
  })

  const roastCardSource = readFileSync(
    new URL("../components/dashboard/ai-roast-card.tsx", import.meta.url),
    "utf8",
  )
  assert.match(roastCardSource, /autoTriggeredDatasetRef\.current\s*===\s*resolvedDatasetKey/)
  assert.match(roastCardSource, /error_kind:\s*errMeta\.errorKind/)
  assert.match(roastCardSource, /http_status:\s*errMeta\.httpStatus/)
  assert.match(roastCardSource, /trackEvent\("ai_roast_full_success"/)
  assert.match(roastCardSource, /trackEvent\("ai_roast_full_error"/)

  const modalSource = readFileSync(
    new URL("../components/recap-plus-modal.tsx", import.meta.url),
    "utf8",
  )
  assert.match(modalSource, /trackEvent\("recap_plus_restore_error"[\s\S]*step:\s*"request"/)
  assert.match(modalSource, /trackEvent\("recap_plus_restore_error"[\s\S]*step:\s*"verify"/)
})

test("requestRoastFull and pass restore helpers attach HTTP status and kind on failure", async () => {
  const originalFetch = globalThis.fetch
  const summary = {
    platform: "youtube" as const,
    locale: "en",
    periodLabel: "2026",
    totalEvents: 100,
    uniqueCreators: 20,
    dailyAverage: 1.5,
    peakHourLabel: "11:00 PM",
    favoriteDay: "Saturday",
    longestStreak: 5,
    topCreators: [{ name: "Veritasium", metric: "10 plays" }],
    topRepeats: [{ title: "Test", plays: 3 }],
  }
  try {
    globalThis.fetch = async () => new Response("Bad Gateway", { status: 502 })
    await assert.rejects(
      () => requestRoastFull(summary, "savage", "tok"),
      (err: unknown) => err instanceof RoastRequestError && err.status === 502 && err.errorKind === "upstream",
    )

    globalThis.fetch = async () => Response.json({ error: "Too many" }, { status: 429 })
    await assert.rejects(
      () => requestPassRestoreCode("user@example.com"),
      (err: unknown) => err instanceof RoastRequestError && err.status === 429 && err.errorKind === "rate_limited",
    )

    globalThis.fetch = async () => Response.json({ error: "Invalid code" }, { status: 400 })
    await assert.rejects(
      () => verifyPassRestoreCode("user@example.com", "123456"),
      (err: unknown) => err instanceof RoastRequestError && err.status === 400 && err.errorKind === "bad_request",
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test("All 5 locales have complete Recap Plus copy without leaking self-hosting pitch or exact AI caps", () => {
  assert.equal(RECAP_PLUS_AMOUNT_CENTS, 399)
  assert.equal(RECAP_PLUS_PRICE_LABEL, "$3.99")
  for (const locale of locales) {
    const copy = getRecapPlusCopy(locale)
    assert.equal(copy.perks.length, 4)
    assert.equal(copy.roast.chapterPreviewTitles.length, 4)
    assert.ok(copy.pricingSection.freeItems.length >= 4)
    assert.ok(copy.pricingSection.plusItems.length >= 4)
    assert.ok(copy.modal.checkoutCta.includes("$3.99"))
    assert.ok(copy.modal.sampleNoticeTitle.length > 0)
    assert.ok(copy.modal.sampleNoticeBody.length > 0)
    assert.ok(copy.modal.sampleUploadCta.length > 0)
    assert.ok(copy.modal.sampleContinueCheckoutCta.includes("$3.99"))
    assert.ok(copy.modal.checkoutEmailNote.length > 0)
    assert.ok(copy.roast.unlockPunchlineLabel.length > 0)
    assert.ok(copy.roast.receiptPreviewTitle.length > 0)
    assert.ok(copy.roast.receiptPreviewSub.length > 0)
    assert.ok(copy.modal.verifyCodeCta.length > 0)
    assert.doesNotMatch(copy.shareCard.unlockToExport, /\$\d/)
    assert.doesNotMatch(copy.shareCard.unlockReceiptCta, /\$\d/)
    assert.doesNotMatch(copy.shareCard.unlockStyleCta, /\$\d/)
    assert.ok(copy.rankings.unlockVaultCta.length > 0)
    assert.ok(copy.modal.freeDownloadCta.length > 0)
    assert.ok(copy.modal.paymentMethodsNote.length > 0)
    assert.doesNotMatch(copy.video.unlockCtaPrefix, /\$\d/)
    assert.doesNotMatch(copy.csv.unlockHistory, /\$\d/)
    assert.doesNotMatch(copy.video.silentBadge, /\bSilent MP4\b/)
    assert.doesNotMatch(copy.modal.fairUseNote, /15\/|100\/|15回/)
    assert.doesNotMatch(copy.modal.eyebrow, /1-YEAR|1-JAHRES|1 AN|1 AÑO|1年間/i)
    assert.equal(copy.modal.compactPerks.length, 4)
    assert.ok(copy.modal.upgradeSubtitleCompact.length > 0)
    assert.ok(copy.modal.includedHeading.length > 0)
    for (const source of ["ai_roast", "story_video", "receipt_card", "circle_studio", "csv_export", "top_rankings", "general"] as const) {
      assert.ok(copy.modal.sourceTitle[source].length > 0)
      assert.ok(copy.modal.sourceCta[source].includes("$3.99"))
      assert.ok(copy.modal.contextLabel[source].length > 0)
    }
    assert.ok(copy.modal.highlightTemplates.rankings.includes("{max}"))
    assert.ok(copy.modal.highlightTemplates.roastVerdict.includes("{verdict}"))
    assert.ok(copy.modal.highlightTemplates.video.includes("{template}"))
    assert.ok(copy.modal.highlightTemplates.csv.includes("{rows}"))
    assert.ok(copy.modal.highlightTemplates.card.includes("{style}"))
    assert.ok(copy.shareCard.postDownloadSaved.length > 0)
    assert.ok(copy.shareCard.postDownloadPrompt.length > 0)
    assert.ok(copy.shareCard.tryReceiptBtn.length > 0)
    assert.ok(copy.shareCard.tryCollageBtn.length > 0)
  }
})

test("RecapPlusModal puts primary checkout CTA above bundle perks and free downloads stay non-blocking", () => {
  const modalSource = readFileSync(new URL("../components/recap-plus-modal.tsx", import.meta.url), "utf8")
  const shareStudioSource = readFileSync(new URL("../components/share-card-studio.tsx", import.meta.url), "utf8")
  const storyDialogSource = readFileSync(new URL("../components/dashboard/story-recap-dialog.tsx", import.meta.url), "utf8")
  const vaultSource = readFileSync(new URL("../components/dashboard/deep-rankings-vault.tsx", import.meta.url), "utf8")
  const videoControlsSource = readFileSync(
    new URL("../components/dashboard/story-video-export-controls.tsx", import.meta.url),
    "utf8",
  )

  const ctaIndex = modalSource.indexOf("copy.sourceCta[sourceFeature]")
  const perksIndex = modalSource.indexOf("orderedPerks.map")
  assert.ok(ctaIndex > 0, "modal renders trigger-specific checkout CTA")
  assert.ok(perksIndex > ctaIndex, "primary checkout CTA appears before compact perks bundle")
  assert.match(modalSource, /dialog\.returnValue\s*=\s*""/)
  assert.doesNotMatch(modalSource, /<ExternalLink/)
  assert.match(modalSource, /previewItems/)
  assert.match(modalSource, /recap_plus_modal_open[\s\S]*is_sample:\s*Boolean\(isSample\)/)
  assert.match(modalSource, /recap_plus_checkout_start[\s\S]*is_sample:\s*Boolean\(isSample\)/)
  assert.match(modalSource, /copy\.sampleNoticeTitle/)
  const sampleUploadIdx = modalSource.indexOf("copy.sampleUploadCta")
  const sampleCheckoutIdx = modalSource.indexOf("copy.sampleContinueCheckoutCta")
  assert.ok(sampleUploadIdx > 0 && sampleCheckoutIdx > sampleUploadIdx, "sample upload CTA precedes secondary checkout CTA")

  const ytDashboard = readFileSync(new URL("../app/(en)/dashboard/page.tsx", import.meta.url), "utf8")
  const spDashboard = readFileSync(new URL("../components/spotify/spotify-dashboard.tsx", import.meta.url), "utf8")
  assert.match(ytDashboard, /<RecapPlusModal[\s\S]*isSample=\{Boolean\(session\?\.isSample\)\}/)
  assert.match(ytDashboard, /<RecapPlusModal[\s\S]*onUploadOwnHistory=\{session\?\.isSample \? handleBackToHome : null\}/)
  assert.match(spDashboard, /<RecapPlusModal[\s\S]*isSample=\{Boolean\(dataset\.isSample\)\}/)
  assert.match(spDashboard, /<RecapPlusModal[\s\S]*onUploadOwnHistory=\{dataset\.isSample \? onReset : null\}/)

  assert.match(vaultSource, /handlePeekLockedRow/)
  assert.match(vaultSource, /previewItems/)
  assert.match(videoControlsSource, /canvas\.toDataURL\("image\/png"\)/)

  assert.doesNotMatch(shareStudioSource, /export_check_poster/)
  assert.doesNotMatch(storyDialogSource, /story_export_check_poster/)
  assert.match(shareStudioSource, /share_card_post_download_nudge/)
  assert.match(storyDialogSource, /story_post_download_nudge/)
})

test("Ko-fi is removed, Feishu webhook is never hardcoded, and legal/API responses hide internal infra details", () => {
  const socialShare = readFileSync(new URL("../components/dashboard/social-share.tsx", import.meta.url), "utf8")
  const spotifyDashboard = readFileSync(new URL("../components/spotify/spotify-dashboard.tsx", import.meta.url), "utf8")
  const feishuNotify = readFileSync(new URL("../lib/feishu-notify.ts", import.meta.url), "utf8")
  const privacy = readFileSync(new URL("../app/(en)/privacy/page.tsx", import.meta.url), "utf8")
  const terms = readFileSync(new URL("../app/(en)/terms/page.tsx", import.meta.url), "utf8")
  const roastSchema = readFileSync(new URL("../lib/roast-schema.ts", import.meta.url), "utf8")
  const roastRoute = readFileSync(new URL("../app/api/roast/route.ts", import.meta.url), "utf8")
  const restoreRequest = readFileSync(new URL("../app/api/plus/restore/request/route.ts", import.meta.url), "utf8")
  const recapPlusModal = readFileSync(new URL("../components/recap-plus-modal.tsx", import.meta.url), "utf8")

  assert.doesNotMatch(recapPlusModal, /name="email"/)

  assert.doesNotMatch(socialShare, /ko-fi/i)
  assert.doesNotMatch(spotifyDashboard, /ko-fi/i)
  assert.doesNotMatch(feishuNotify, /open\.feishu\.cn\/open-apis\/bot\/v2\/hook\//)
  assert.doesNotMatch(privacy, /\b(D1|IndexedDB|Cloudflare)\b/i)
  assert.doesNotMatch(terms, /\b(D1|IndexedDB|Cloudflare)\b/i)
  assert.match(terms, /30-Day Pass/)
  assert.match(terms, /no recurring subscription/i)
  assert.doesNotMatch(roastSchema, /\bmodel\s*:/)
  assert.doesNotMatch(roastRoute, /Response\.json\(\s*\{\s*error:\s*message\b/)
  assert.doesNotMatch(restoreRequest, /cooldown\s*:\s*true/)
})

test("Share card free/Plus boundary gates advanced styles, collage, custom photos, and clean exports", () => {
  assert.equal(isFreeShareCardConfig("youtube", { template: "poster", artworkId: "yt-night-owl", hideWatermark: false }), true)
  assert.equal(isFreeShareCardConfig("youtube", { template: "poster", artworkId: "yt-cinema-prism", hideWatermark: false }), true)
  assert.equal(isFreeShareCardConfig("youtube", { template: "poster", artworkId: "sp-evening-vinyl", hideWatermark: false }), false)
  assert.equal(isFreeShareCardConfig("youtube", { template: "poster", artworkId: "collage", hideWatermark: false }), false)
  assert.equal(isFreeShareCardConfig("youtube", { template: "poster", artworkId: "custom", hideWatermark: false }), false)
  assert.equal(isFreeShareCardConfig("youtube", { template: "poster", artworkId: "yt-night-owl", hideWatermark: true }), false)
  assert.equal(isFreeShareCardConfig("youtube", { template: "ticket", artworkId: "yt-night-owl", hideWatermark: false }), false)
  assert.equal(isFreeShareCardConfig("youtube", { template: "editorial", artworkId: "yt-night-owl", hideWatermark: false }), false)
  assert.equal(isFreeShareCardConfig("youtube", { template: "receipt", artworkId: "yt-night-owl", hideWatermark: false }), false)
  assert.equal(isFreeShareCardConfig("spotify", { template: "poster", artworkId: "sp-evening-vinyl", hideWatermark: false }), true)
})

test("YouTube and Spotify analyses expose >10 ranked items with first/last dates for Top 100 vault", () => {
  const ytSample = createSampleYoutubeSession()
  const ytAnalysis = analyzeYoutubeDataset(ytSample.dataset, DEFAULT_YOUTUBE_FILTERS)
  assert.ok(ytAnalysis.data)
  assert.ok(ytAnalysis.data.channelCounts.length > 10)
  assert.ok(ytAnalysis.data.channelCounts[0].firstWatchedDate)
  assert.ok(ytAnalysis.data.topVideos[0].firstWatchedDate)

  const spSample = createSampleSpotifyDataset()
  const spAnalysis = analyzeSpotifyStreams(spSample)
  assert.ok(spAnalysis.topArtists.length > 10)
  assert.ok(spAnalysis.topArtists[0].firstPlayedDate)
  assert.ok(spAnalysis.topTracks[0].firstPlayedDate)
})

test("stripCheckoutCallbackParams removes all Anyway callback params while preserving app query state", () => {
  const paidUrl =
    "https://playbackstats.com/dashboard?lang=fr&period=2026&anyway_order_id=ORD123&checkout=success&order_no=pbplus-youtube-abc&platform=youtube&product=recap_plus&sig=jwt.token.sig&status=paid#top"
  assert.equal(stripCheckoutCallbackParams(paidUrl), "/dashboard?lang=fr&period=2026#top")

  const bookmarkedResidual =
    "https://playbackstats.com/dashboard?anyway_order_id=ORD123&platform=youtube&product=recap_plus&sig=jwt.token.sig&status=paid"
  assert.equal(stripCheckoutCallbackParams(bookmarkedResidual), "/dashboard")

  assert.equal(stripCheckoutCallbackParams("https://playbackstats.com/dashboard?lang=ja&status=keep"), null)
})

test("resolvePendingYoutubeSource distinguishes fresh uploads, session resumes, and checkout restores", () => {
  assert.equal(resolvePendingYoutubeSource({ restoreSource: "fresh_upload" }), "fresh_upload")
  assert.equal(resolvePendingYoutubeSource({ restoreSource: "session_resume" }), "session_resume")
  assert.equal(resolvePendingYoutubeSource({ restoreSource: "checkout_restore" }), "checkout_restore")
  assert.equal(resolvePendingYoutubeSource({}), "checkout_restore")

  const uploadSource = readFileSync(new URL("../components/file-upload-form.tsx", import.meta.url), "utf8")
  assert.match(uploadSource, /savePendingDataset\("youtube", handoff\)/)
  assert.match(uploadSource, /saveLocalSessionMeta\("youtube"/)
})

test("Waffo helpers normalize keys, parse display amounts and metadata, and check payment status", () => {
  const samplePem = "-----BEGIN PRIVATE KEY-----\nABC123\n-----END PRIVATE KEY-----"
  assert.equal(normalizeWaffoPrivateKey(samplePem.replace(/\n/g, "\\n")), samplePem)
  assert.equal(normalizeWaffoPrivateKey(Buffer.from(samplePem, "utf8").toString("base64")), samplePem)

  assert.equal(parseDisplayAmountToCents("3.99"), 399)
  assert.equal(parseDisplayAmountToCents(3.99), 399)
  assert.equal(parseDisplayAmountToCents(""), undefined)

  assert.deepEqual(parseWaffoMetadata('{"platform":"spotify","email":"User@Test.com"}'), {
    platform: "spotify",
    email: "User@Test.com",
  })
  assert.equal(
    extractWaffoCustomerEmail({ metadata: '{"email":"Buyer@Example.com"}' }),
    "buyer@example.com",
  )
  assert.equal(extractWaffoCustomerEmail({ buyerEmail: " Direct@Example.com " }), "direct@example.com")

  assert.equal(isWaffoOrderPaid({ id: "ORD_1", status: "completed" }), true)
  assert.equal(isWaffoOrderPaid({ id: "ORD_2", status: "pending" }), false)
  assert.equal(isWaffoPaymentRefunded({ id: "PAY_1", refundStatus: "refunded" }), true)
  assert.equal(isWaffoPaymentRefunded({ id: "PAY_2", refundStatus: "none" }), false)
})

test("verifyWaffoWebhookEvent validates RSA-SHA256 signature and enforces storeId and mode scope", () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  })

  const makeSigned = (payload: Record<string, unknown>) => {
    const rawBody = JSON.stringify(payload)
    const timestamp = String(Date.now())
    const signer = createSign("RSA-SHA256")
    signer.update(`${timestamp}.${rawBody}`)
    signer.end()
    const v1 = signer.sign(privateKey, "base64")
    return { rawBody, signature: `t=${timestamp},v1=${v1}` }
  }

  const validPayload = {
    eventId: "EVT_test_1",
    eventType: "order.completed",
    storeId: DEFAULT_WAFFO_STORE_ID,
    mode: "prod",
    data: {
      orderId: "ORD_test_1",
      orderMerchantExternalId: "pbplus-youtube-test001",
      buyerEmail: "buyer@example.com",
    },
  }
  const { rawBody, signature } = makeSigned(validPayload)
  const verified = verifyWaffoWebhookEvent(rawBody, signature, {
    environment: "prod",
    storeId: DEFAULT_WAFFO_STORE_ID,
    publicKey,
  })
  assert.equal(verified.eventId, "EVT_test_1")

  const wrongStore = makeSigned({ ...validPayload, storeId: "STO_other" })
  assert.throws(
    () =>
      verifyWaffoWebhookEvent(wrongStore.rawBody, wrongStore.signature, {
        environment: "prod",
        storeId: DEFAULT_WAFFO_STORE_ID,
        publicKey,
      }),
    WaffoWebhookScopeError,
  )

  const wrongMode = makeSigned({ ...validPayload, mode: "test" })
  assert.throws(
    () =>
      verifyWaffoWebhookEvent(wrongMode.rawBody, wrongMode.signature, {
        environment: "prod",
        storeId: DEFAULT_WAFFO_STORE_ID,
        publicKey,
      }),
    WaffoWebhookScopeError,
  )
})

test("Dirty UTM sanitizer strips Markdown tails, quotes, and trailing slashes", () => {
  assert.equal(sanitizeUtmSource("chatgpt.com)Playback"), "chatgpt.com")
  assert.equal(sanitizeUtmSource("chatgpt.com)"), "chatgpt.com")
  assert.equal(sanitizeUtmSource("chatgpt.com](https://playbackstats.com)"), "chatgpt.com")
  assert.equal(sanitizeUtmSource("ainews247.org/"), "ainews247.org")
  assert.equal(sanitizeUtmSource("https://ainews247.org///"), "ainews247.org")
  assert.equal(sanitizeUtmSource('"Reddit.com"'), "reddit.com")
  assert.equal(sanitizeUtmCampaign("Spring_(2026))Extra"), "Spring_(2026)")
})

test("First-touch attribution captures SEO guide entry paths, upgrades direct visits on UTM/click_id, and ignores gateways", () => {
  // 1. Direct landing on a localized SEO guide records first_entry_path
  const directLanding = resolveOrderAttribution(null, {
    url: "https://playbackstats.com/es/guides/spotify-extended-streaming-history",
    referrer: "",
  })
  assert.deepEqual(directLanding, {
    first_source: "direct",
    first_medium: "direct",
    first_entry_path: "/es/guides/spotify-extended-streaming-history",
  })

  // 2. Internal navigation and payment/OAuth returns never overwrite first-touch
  const afterInternalNav = resolveOrderAttribution(directLanding, {
    url: "https://playbackstats.com/es/spotify",
    referrer: "https://playbackstats.com/es/guides/spotify-extended-streaming-history",
  })
  assert.deepEqual(afterInternalNav, directLanding)

  for (const ignoredRef of [
    "https://checkout.waffo.ai/pay/cs_123",
    "https://checkout.anyway.sh/s/123",
    "https://checkout.stripe.com/c/pay/123",
    "https://checkout.dodopayments.com/session/123",
    "https://www.paypal.com/checkoutnow",
    "https://accounts.google.com/ServiceLogin",
  ]) {
    const afterGateway = resolveOrderAttribution(directLanding, {
      url: "https://playbackstats.com/dashboard?checkout=success",
      referrer: ignoredRef,
    })
    assert.deepEqual(afterGateway, directLanding)
  }

  // 3. Direct snapshot upgrades source/medium/campaign/click_id when explicit UTM or ad click_id arrives, preserving first_entry_path
  const upgraded = resolveOrderAttribution(directLanding, {
    url: "https://playbackstats.com/spotify?utm_source=chatgpt.com)Playback&utm_medium=referral&utm_campaign=wrapped_2026&gclid=EAIaIQobChMI",
    referrer: "https://chatgpt.com/",
  })
  assert.deepEqual(upgraded, {
    first_source: "chatgpt.com",
    first_medium: "referral",
    first_campaign: "wrapped_2026",
    first_entry_path: "/es/guides/spotify-extended-streaming-history",
    first_referrer: "https://chatgpt.com/",
    click_id: "EAIaIQobChMI",
  })

  // 4. Subsequent ad/UTM clicks do not overwrite an already-attributed first-touch snapshot
  const secondCampaign = resolveOrderAttribution(upgraded, {
    url: "https://playbackstats.com/tiktok?utm_source=reddit&utm_medium=cpc&msclkid=MSFT123",
  })
  assert.deepEqual(secondCampaign, upgraded)

  // 5. Organic Google search landing + cookie roundtrip + gateway metadata shaping
  const organic = resolveOrderAttribution(null, {
    url: "https://playbackstats.com/guides/how-to-get-tiktok-wrapped",
    referrer: "https://www.google.co.jp/search?q=tiktok+wrapped",
  })
  assert.equal(organic.first_source, "google")
  assert.equal(organic.first_medium, "organic")
  assert.equal(organic.first_entry_path, "/guides/how-to-get-tiktok-wrapped")

  const serialized = serializeOrderAttrCookie(upgraded, true)
  assert.match(serialized, /^order_attr=.*Max-Age=2592000; SameSite=Lax; Secure$/)
  const rawCookieVal = serialized.split(";")[0]!.slice("order_attr=".length)
  assert.deepEqual(parseOrderAttrCookie(rawCookieVal), upgraded)

  assert.deepEqual(buildGatewayAttributionMetadata(upgraded), {
    utm_source: "chatgpt.com",
    utm_medium: "referral",
    utm_campaign: "wrapped_2026",
    entry_path: "/es/guides/spotify-extended-streaming-history",
    referrer: "https://chatgpt.com/",
  })

  const feishuLines = buildFeishuOrderLines(
    {
      type: "order_paid",
      orderNo: "pbplus-spotify-abc12345",
      anywayOrderId: "ORD_999",
      email: "user@example.com",
      platform: "spotify",
      amountCents: 399,
      currency: "USD",
      firstSource: upgraded.first_source,
      firstMedium: upgraded.first_medium,
      firstCampaign: upgraded.first_campaign,
      firstEntryPath: upgraded.first_entry_path,
      source: "verify",
    },
    "2026-12-26 06:00:00 UTC",
  ).join("\n")
  assert.match(feishuLines, /\*\*首次来源\*\*：`chatgpt\.com` \(referral\) · campaign: `wrapped_2026`/)
  assert.match(feishuLines, /\*\*着陆页\*\*：`\/es\/guides\/spotify-extended-streaming-history`/)

  // 6. QR referral (?r=qr) resolves to circle_qr first-touch attribution and respects explicit UTM precedence
  const qrPng = resolveOrderAttribution(null, {
    url: "https://playbackstats.com/spotify?r=qr",
  })
  assert.deepEqual(qrPng, {
    first_source: "circle_qr",
    first_medium: "qr",
    first_campaign: "circle_png_qr",
    first_entry_path: "/spotify",
  })

  const qrShared = resolveOrderAttribution(null, {
    url: "https://playbackstats.com/s/au9t92qv?r=qr",
  })
  assert.deepEqual(qrShared, {
    first_source: "circle_qr",
    first_medium: "qr",
    first_campaign: "shared_circle_qr",
    first_entry_path: "/s/au9t92qv",
  })

  // Subsequent internal click from /s/[slug] with utm_source=circle_share preserves original circle_qr first-touch
  const afterShareCta = resolveOrderAttribution(qrShared, {
    url: "https://playbackstats.com/spotify?utm_source=circle_share&utm_medium=social",
  })
  assert.deepEqual(afterShareCta, qrShared)

  // Explicit UTM overrides ?r=qr on the same URL
  const utmWinsOverQr = resolveOrderAttribution(null, {
    url: "https://playbackstats.com/spotify?r=qr&utm_source=reddit&utm_medium=social",
  })
  assert.equal(utmWinsOverQr.first_source, "reddit")
  assert.equal(utmWinsOverQr.first_medium, "social")
})

test("D1 plus_passes persists attribution columns and falls back safely when columns are absent", async () => {
  const rows = new Map<string, PlusPassRecord>()
  const alterQueries: string[] = []

  const modernMockDb: D1DatabaseLike = {
    prepare(query: string) {
      let bound: unknown[] = []
      return {
        bind(...values: unknown[]) {
          bound = values
          return this
        },
        async run() {
          if (query.startsWith("ALTER TABLE plus_passes ADD COLUMN")) {
            alterQueries.push(query)
            return { success: true }
          }
          if (query.includes("INSERT INTO plus_passes") && query.includes("utm_source")) {
            const [
              orderNo,
              sessionId,
              email,
              platform,
              locale,
              amountCents,
              currency,
              utmSource,
              utmMedium,
              utmCampaign,
              firstEntryPath,
              initialReferrer,
              createdAt,
              updatedAt,
            ] = bound as [
              string,
              string,
              string,
              string,
              string,
              number,
              string,
              string | null,
              string | null,
              string | null,
              string | null,
              string | null,
              number,
              number,
            ]
            rows.set(orderNo, {
              order_no: orderNo,
              session_id: sessionId,
              anyway_order_id: null,
              email,
              platform,
              locale,
              status: "pending",
              amount_cents: amountCents,
              currency,
              utm_source: utmSource,
              utm_medium: utmMedium,
              utm_campaign: utmCampaign,
              first_entry_path: firstEntryPath,
              initial_referrer: initialReferrer,
              paid_at: null,
              expires_at: null,
              receipt_email_sent_at: null,
              feishu_paid_notified_at: null,
              created_at: createdAt,
              updated_at: updatedAt,
            })
            return { success: true, meta: { changes: 1 } }
          }
          if (query.includes("UPDATE plus_passes") && query.includes("utm_source")) {
            const orderNo = bound[bound.length - 1] as string
            const existing = rows.get(orderNo)
            if (existing) {
              existing.status = "paid"
              existing.anyway_order_id = (bound[1] as string | null) ?? existing.anyway_order_id
              existing.email = existing.email || (bound[2] as string)
              existing.utm_source = existing.utm_source ?? (bound[3] as string | null)
              existing.utm_medium = existing.utm_medium ?? (bound[4] as string | null)
              existing.utm_campaign = existing.utm_campaign ?? (bound[5] as string | null)
              existing.first_entry_path = existing.first_entry_path ?? (bound[6] as string | null)
              existing.initial_referrer = existing.initial_referrer ?? (bound[7] as string | null)
              existing.paid_at = bound[8] as number
              existing.expires_at = bound[9] as number
            }
            return { success: true, meta: { changes: 1 } }
          }
          return { success: true }
        },
        async first<T>() {
          const lookupKey = bound[0] as string
          const found = rows.get(lookupKey) ?? null
          return found as T | null
        },
        async all() {
          return { results: [] }
        },
      }
    },
  }

  await createPendingPass(modernMockDb, {
    orderNo: "pbplus-tiktok-attr001",
    sessionId: "cs_attr_001",
    email: "buyer@example.com",
    platform: "tiktok",
    locale: "es",
    attribution: {
      first_source: "chatgpt.com",
      first_medium: "referral",
      first_campaign: "geo_guides",
      first_entry_path: "/es/guides/how-to-get-tiktok-wrapped",
      first_referrer: "https://chatgpt.com/",
    },
  })
  assert.equal(alterQueries.length, 5, "ensures 5 attribution columns once per DB isolate")

  const paid = await markPassPaid(modernMockDb, {
    orderNo: "pbplus-tiktok-attr001",
    anywayOrderId: "ORD_waffo_1",
  })
  assert.equal(alterQueries.length, 5, "does not re-run ALTER TABLE on subsequent queries")
  assert.equal(paid?.status, "paid")
  assert.equal(paid?.utm_source, "chatgpt.com")
  assert.equal(paid?.first_entry_path, "/es/guides/how-to-get-tiktok-wrapped")

  // Legacy D1 fallback: rejects ALTER TABLE and new columns, must cleanly fall back to base INSERT
  let baseInsertCalled = false
  const legacyMockDb: D1DatabaseLike = {
    prepare(query: string) {
      return {
        bind() {
          return this
        },
        async run() {
          if (query.startsWith("ALTER TABLE")) {
            throw new Error("D1_ERROR: not authorized to alter schema")
          }
          if (query.includes("utm_source")) {
            throw new Error("D1_ERROR: table plus_passes has no column named utm_source")
          }
          if (query.includes("INSERT INTO plus_passes")) {
            baseInsertCalled = true
          }
          return { success: true, meta: { changes: 1 } }
        },
        async first() {
          return null
        },
        async all() {
          return { results: [] }
        },
      }
    },
  }

  await createPendingPass(legacyMockDb, {
    orderNo: "pbplus-youtube-legacy001",
    sessionId: "cs_legacy_001",
    email: "",
    platform: "youtube",
    attribution: {
      first_source: "google",
      first_medium: "organic",
      first_entry_path: "/",
    },
  })
  assert.equal(baseInsertCalled, true)
})

test("Rybbit pre-load queue caps at 32 events, flushes with __RYBBIT_DEBUG__, and verifyRecapPlusCheckout emits idempotent purchase_completed", async () => {
  const originalWindow = (globalThis as Record<string, unknown>).window
  const originalFetch = globalThis.fetch
  const storage = new Map<string, string>()
  const receivedEvents: Array<{ name: string; props?: Record<string, unknown> }> = []

  const mockWindow = {
    location: {
      hostname: "localhost",
      pathname: "/dashboard",
      href: "http://localhost:3000/dashboard",
      protocol: "http:",
    },
    __RYBBIT_DEBUG__: true,
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, val: string) => {
        storage.set(key, val)
      },
      removeItem: (key: string) => {
        storage.delete(key)
      },
    },
    dispatchEvent: () => true,
    rybbit: undefined as
      | { event: (name: string, props?: Record<string, unknown>) => void }
      | undefined,
  }

  try {
    ;(globalThis as Record<string, unknown>).window = mockWindow
    resetAnalyticsQueue()

    for (let i = 0; i < 35; i += 1) {
      trackEvent(`early_event_${i}`, { idx: i, dropped: undefined })
    }
    assert.equal(getQueuedAnalyticsCount(), 32)

    mockWindow.rybbit = {
      event: (name, props) => {
        receivedEvents.push({ name, props })
      },
    }
    assert.equal(flushAnalyticsQueue(), 32)
    assert.equal(getQueuedAnalyticsCount(), 0)
    assert.equal(receivedEvents[0]?.name, "early_event_3")
    assert.deepEqual(receivedEvents[0]?.props, { idx: 3 })
    assert.equal(receivedEvents[31]?.name, "early_event_34")

    receivedEvents.length = 0
    storage.set(
      ORDER_ATTR_STORAGE_KEY,
      JSON.stringify({
        first_source: "chatgpt.com",
        first_medium: "referral",
        first_entry_path: "/guides/youtube-watch-history-json",
      }),
    )

    const token = await signPlusToken({
      sid: "pbplus-spotify-paid999",
      email: "paid@example.com",
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    })

    globalThis.fetch = async () =>
      Response.json({
        unlocked: true,
        orderNo: "pbplus-spotify-paid999",
        sessionId: "cs_paid_999",
        status: "completed",
        platform: "spotify",
        paymentProvider: "waffo",
        amountCents: 399,
        currency: "USD",
        firstSource: "chatgpt.com",
        firstEntryPath: "/es/guides/spotify-extended-streaming-history",
        token,
      })

    const firstVerify = await verifyRecapPlusCheckout({ orderNo: "pbplus-spotify-paid999" })
    assert.equal(firstVerify.unlocked, true)
    assert.ok(storage.get(`${PAID_ORDER_DEDUPE_PREFIX}pbplus-spotify-paid999`))

    // Second verification for the same order_no must NOT emit a duplicate purchase_completed
    const secondVerify = await verifyRecapPlusCheckout({ orderNo: "pbplus-spotify-paid999" })
    assert.equal(secondVerify.unlocked, true)

    const purchaseEvents = receivedEvents.filter((e) => e.name === "purchase_completed")
    assert.equal(purchaseEvents.length, 1)
    assert.deepEqual(purchaseEvents[0]?.props, {
      order_no: "pbplus-spotify-paid999",
      platform: "spotify",
      payment_provider: "waffo",
      revenue_usd: 3.99,
      currency: "USD",
      first_source: "chatgpt.com",
      first_entry_path: "/es/guides/spotify-extended-streaming-history",
    })
  } finally {
    resetAnalyticsQueue()
    globalThis.fetch = originalFetch
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window
    } else {
      ;(globalThis as Record<string, unknown>).window = originalWindow
    }
  }
})

test("DeepRankingsVault helpers obscure previews cleanly and build safe outbound links", () => {
  assert.deepEqual(splitObscuredName("MrBeast"), { prefix: "Mr", rest: "Beast" })
  assert.deepEqual(splitObscuredName("MKBHD Studio"), { prefix: "MKB", rest: "HD Studio" })

  const previews = buildVaultPreviewItems(
    [
      { rank: 11, title: "Veritasium", firstDate: "2019-03-14" },
      { rank: 12, title: "3Blue1Brown", firstDate: "2020-07-02" },
    ],
    0,
    3,
  )
  assert.deepEqual(previews, [
    { rank: 11, prefix: "Ve", rest: "ritasium", meta: "2019" },
    { rank: 12, prefix: "3B", rest: "lue1Brown", meta: "2020" },
  ])

  assert.equal(
    buildYoutubeVaultExternalUrl("https://www.youtube.com/watch?v=koe3BwERD0c"),
    "https://www.youtube.com/watch?v=koe3BwERD0c",
  )
  assert.equal(buildYoutubeVaultExternalUrl("javascript:alert(1)"), undefined)
  assert.equal(
    buildSpotifyVaultExternalUrl("spotify:track:4cOdK2wGLETKBW3PvgPWqT", "Never Gonna Give You Up", "Rick Astley"),
    "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
  )
  assert.equal(
    buildSpotifyVaultExternalUrl(undefined, "Green & Purple", "Travis Scott"),
    "https://open.spotify.com/search/Green%20%26%20Purple%20Travis%20Scott",
  )
})

test("Top 100 funnel optimizations wire direct locked-row modal, search previews, hero shortcuts, and session resume", () => {
  const vaultSource = readFileSync(new URL("../components/dashboard/deep-rankings-vault.tsx", import.meta.url), "utf8")
  const mobileShellSource = readFileSync(new URL("../components/mobile/mobile-dashboard-shell.tsx", import.meta.url), "utf8")
  const ytDashboard = readFileSync(new URL("../app/(en)/dashboard/page.tsx", import.meta.url), "utf8")
  const spDashboard = readFileSync(new URL("../components/spotify/spotify-dashboard.tsx", import.meta.url), "utf8")
  const ytmDashboard = readFileSync(new URL("../components/youtube-music/youtube-music-dashboard.tsx", import.meta.url), "utf8")
  const spAnalyzer = readFileSync(new URL("../components/spotify/spotify-analyzer.tsx", import.meta.url), "utf8")
  const ytmAnalyzer = readFileSync(new URL("../components/youtube-music/youtube-music-analyzer.tsx", import.meta.url), "utf8")
  const uploadForm = readFileSync(new URL("../components/file-upload-form.tsx", import.meta.url), "utf8")

  // P0-1: Locked rows open modal directly; search matches render blurred preview rows
  assert.match(vaultSource, /handlePeekLockedRow[\s\S]*handleTriggerUnlock\(`rank_\$\{rank\}_row`/)
  assert.doesNotMatch(vaultSource, /peekedRank/)
  assert.match(vaultSource, /history_search_row_click/)
  assert.match(vaultSource, /searchMatches\.slice\(0, 3\)\.map/)

  // P1-4: Unlocked entries render safe external links
  assert.match(vaultSource, /row\.externalUrl[\s\S]*rel="noopener noreferrer"/)

  // P0-2: Mobile tab label defaults to Top 100, MobileOverviewBridge routes to rankings, and Heroes have Top 100 & Search jump
  assert.match(mobileShellSource, /chartsLabel = "Top 100"/)
  assert.match(mobileShellSource, /onOpenRankings\?: \(\) => void/)
  assert.match(ytDashboard, /hero_rankings_jump/)
  assert.match(ytDashboard, /onOpenRankings=\{/)
  assert.match(spDashboard, /hero_rankings_jump/)
  assert.match(spDashboard, /onOpenRankings=\{/)
  assert.match(ytmDashboard, /hero_rankings_jump/)
  assert.match(ytmDashboard, /onOpenRankings=\{/)

  // P1-3: Resume banners and local session metadata are wired across YouTube, Spotify, and YouTube Music
  assert.match(uploadForm, /LocalSessionResumeBanner/)
  assert.match(spAnalyzer, /LocalSessionResumeBanner/)
  assert.match(ytmAnalyzer, /LocalSessionResumeBanner/)
  assert.match(ytDashboard, /handleClearLocalSession/)
})

test("local session metadata helper saves, reads, expires, and clears sessionStorage cleanly", () => {
  const originalWindow = (globalThis as Record<string, unknown>).window
  const sessionStore = new Map<string, string>()
  try {
    ;(globalThis as Record<string, unknown>).window = {
      sessionStorage: {
        getItem: (k: string) => sessionStore.get(k) ?? null,
        setItem: (k: string, v: string) => {
          sessionStore.set(k, v)
        },
        removeItem: (k: string) => {
          sessionStore.delete(k)
        },
      },
    }

    assert.equal(getLocalSessionMeta("youtube"), null)
    saveLocalSessionMeta("youtube", { recordCount: 18420, locale: "en" })
    const saved = getLocalSessionMeta("youtube")
    assert.equal(saved?.platform, "youtube")
    assert.equal(saved?.recordCount, 18420)
    assert.equal(saved?.locale, "en")

    clearLocalSessionMeta("youtube")
    assert.equal(getLocalSessionMeta("youtube"), null)
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window
    } else {
      ;(globalThis as Record<string, unknown>).window = originalWindow
    }
  }
})
