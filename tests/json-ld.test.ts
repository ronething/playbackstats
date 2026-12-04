import assert from "node:assert/strict"
import test from "node:test"

import {
  buildGuideStructuredData,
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
