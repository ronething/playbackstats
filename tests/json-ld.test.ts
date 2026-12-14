import assert from "node:assert/strict"
import test from "node:test"

import {
  PLAYBACK_STATS_GITHUB_URL,
  PLAYBACK_STATS_MIT_LICENSE_URL,
  buildBreadcrumbSchema,
  buildGuideStructuredData,
  buildOrganizationSchema,
  buildWebApplicationSchema,
  buildWebSiteSchema,
  normalizeJsonLdEntries,
  serializeJsonLdEntry,
} from "../lib/json-ld.ts"

test("buildGuideStructuredData produces individual schema.org objects with @context", () => {
  const entries = buildGuideStructuredData({
    url: "https://playbackstats.com/guides/how-to-see-most-watched-youtube-channels",
    headline: "How to See Your Most Watched YouTube Channels",
    description: "Step-by-step Takeout export guide.",
    breadcrumbs: [
      { name: "Home", url: "https://playbackstats.com/" },
      { name: "Most Watched Channels", url: "https://playbackstats.com/guides/how-to-see-most-watched-youtube-channels" },
    ],
    faqs: [{ question: "Does it stay local?", answer: "Yes, everything runs locally in your browser." }],
  })

  assert.equal(entries.length, 3)
  assert.deepEqual(
    entries.map((entry) => entry["@type"]),
    ["Article", "BreadcrumbList", "FAQPage"],
  )

  for (const entry of normalizeJsonLdEntries(entries)) {
    const serialized = serializeJsonLdEntry(entry)
    const parsed = JSON.parse(serialized) as Record<string, unknown>
    assert.equal(Array.isArray(parsed), false)
    assert.equal(typeof parsed["@context"], "string")
    assert.equal((parsed["@context"] as string).toLowerCase(), "https://schema.org")
  }
})

test("normalizeJsonLdEntries wraps single object and serializeJsonLdEntry escapes '<'", () => {
  const single = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Playback <Stats>",
  }

  const normalized = normalizeJsonLdEntries(single)
  assert.equal(normalized.length, 1)

  const serialized = serializeJsonLdEntry(normalized[0])
  assert.doesNotMatch(serialized, /</)
  assert.match(serialized, /\\u003cStats>/)
  assert.deepEqual(JSON.parse(serialized), single)
})

test("landing schema builders expose free accessibility, open-source repository, and offers", () => {
  const app = buildWebApplicationSchema({
    name: "Playback Stats",
    url: "https://playbackstats.com/",
    inLanguage: "en",
    description: "Private browser-local YouTube history analyzer.",
    featureList: ["Top channels", "Repeat videos"],
  })
  const org = buildOrganizationSchema()
  const site = buildWebSiteSchema("en")
  const crumbs = buildBreadcrumbSchema([
    { name: "Playback Stats", url: "https://playbackstats.com/" },
    { name: "Spotify Analyzer", url: "https://playbackstats.com/spotify" },
  ])

  assert.equal(app["@type"], "WebApplication")
  assert.equal(app.isAccessibleForFree, true)
  assert.equal(app.license, PLAYBACK_STATS_MIT_LICENSE_URL)
  assert.deepEqual(app.sameAs, [PLAYBACK_STATS_GITHUB_URL])
  assert.equal((app.offers as unknown[]).length, 2)
  assert.deepEqual(org.sameAs, [PLAYBACK_STATS_GITHUB_URL])
  assert.equal(site["@type"], "WebSite")
  assert.equal((crumbs.itemListElement as unknown[]).length, 2)
})
