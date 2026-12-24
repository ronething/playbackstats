import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import {
  buildAttributedShareUrl,
  buildChannelIntentUrl,
  buildShareMessage,
  isInAppBrowser,
} from "../lib/social-share.ts"

test("buildAttributedShareUrl adds channel attribution cleanly without clobbering existing params", () => {
  assert.equal(buildAttributedShareUrl("https://playbackstats.com/", "whatsapp"), "https://playbackstats.com/?s=wa")
  assert.equal(
    buildAttributedShareUrl("https://playbackstats.com/fr/spotify", "messages"),
    "https://playbackstats.com/fr/spotify?s=sms",
  )
  assert.equal(
    buildAttributedShareUrl("https://playbackstats.com/dashboard?period=2026", "card"),
    "https://playbackstats.com/dashboard?period=2026&s=card",
  )
  assert.equal(
    buildAttributedShareUrl("https://playbackstats.com/?s=old", "threads"),
    "https://playbackstats.com/?s=th",
  )
})

test("buildShareMessage builds privacy-safe copy for YouTube and Spotify", () => {
  const ytReal = buildShareMessage({ platform: "youtube", archetypeTitle: "Night Owl", isSample: false })
  assert.match(ytReal, /Night Owl/)
  assert.match(ytReal, /YouTube DNA/)
  assert.match(ytReal, /100% privately/)

  const ytSample = buildShareMessage({ platform: "youtube", archetypeTitle: "Night Owl", isSample: true })
  assert.doesNotMatch(ytSample, /Night Owl/)
  assert.match(ytSample, /YouTube watch history/)

  const spReal = buildShareMessage({ platform: "spotify", archetypeTitle: "Evening Listener", isSample: false })
  assert.match(spReal, /Evening Listener/)
  assert.match(spReal, /Spotify DNA/)
})

test("buildChannelIntentUrl encodes native share intents for all channels", () => {
  const url = "https://playbackstats.com/?s=wa"
  const text = "Check your viewing DNA"

  assert.equal(
    buildChannelIntentUrl("messages", { url, text }),
    `sms:?&body=${encodeURIComponent(`${text} ${url}`)}`,
  )
  assert.equal(
    buildChannelIntentUrl("whatsapp", { url, text }),
    `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
  )
  assert.equal(
    buildChannelIntentUrl("twitter", { url, text }),
    `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
  )
  assert.equal(
    buildChannelIntentUrl("threads", { url, text }),
    `https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${url}`)}`,
  )
  assert.equal(
    buildChannelIntentUrl("reddit", { url, text }),
    `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`,
  )
  assert.equal(
    buildChannelIntentUrl("facebook", { url, text }),
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  )
})

test("isInAppBrowser detects major social webviews and ignores normal browsers", () => {
  assert.equal(isInAppBrowser("Mozilla/5.0 Instagram 310.0.0.0 iPhone"), true)
  assert.equal(isInAppBrowser("Mozilla/5.0 BytedanceWebview/d8a21c6 TikTok"), true)
  assert.equal(isInAppBrowser("Mozilla/5.0 Snapchat/12.50"), true)
  assert.equal(
    isInAppBrowser(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1",
    ),
    false,
  )
})

test("Dashboards use zero-dependency SocialShareBar without react-share and allow free poster sharing", () => {
  const pkg = readFileSync(new URL("../package.json", import.meta.url), "utf8")
  const ytSocial = readFileSync(new URL("../components/dashboard/social-share.tsx", import.meta.url), "utf8")
  const spDashboard = readFileSync(new URL("../components/spotify/spotify-dashboard.tsx", import.meta.url), "utf8")
  const studio = readFileSync(new URL("../components/share-card-studio.tsx", import.meta.url), "utf8")

  assert.doesNotMatch(pkg, /"react-share"/)
  assert.doesNotMatch(ytSocial, /react-share/)
  assert.doesNotMatch(spDashboard, /react-share/)
  assert.match(ytSocial, /<SocialShareBar/)
  assert.match(spDashboard, /<SocialShareBar/)
  assert.match(studio, /!requiresPlusExport && \(canNativeShare \|\| canCopy\)/)
  assert.match(studio, /key="mobile-sticky-free-export"/)
  assert.match(studio, /key="zoom-free-export"/)
})
