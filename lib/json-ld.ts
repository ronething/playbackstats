export type JsonLdEntry = Record<string, unknown>

export const PLAYBACK_STATS_SITE_URL = "https://playbackstats.com"
export const PLAYBACK_STATS_GITHUB_URL = "https://github.com/ronething/playbackstats"
export const PLAYBACK_STATS_MIT_LICENSE_URL = "https://opensource.org/licenses/MIT"

export interface BreadcrumbItem {
  name: string
  url: string
}

export interface WebApplicationSchemaInput {
  name: string
  url: string
  inLanguage: string
  description: string
  featureList: string[]
}

export interface GuideVideoSchemaInput {
  name: string
  description: string
  thumbnailUrl: string[]
  uploadDate: string
  duration: string
  embedUrl: string
}

export interface GuideStructuredDataInput {
  url: string
  headline: string
  description: string
  inLanguage?: string
  imagePath?: string
  breadcrumbs: BreadcrumbItem[]
  faqs?: Array<{ question: string; answer: string }>
  video?: GuideVideoSchemaInput
}

export function buildOrganizationSchema(): JsonLdEntry {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Playback Stats",
    url: PLAYBACK_STATS_SITE_URL,
    logo: `${PLAYBACK_STATS_SITE_URL}/og-youtube.jpg`,
    sameAs: [PLAYBACK_STATS_GITHUB_URL],
  }
}

export function buildWebSiteSchema(inLanguage = "en"): JsonLdEntry {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Playback Stats",
    url: PLAYBACK_STATS_SITE_URL,
    inLanguage,
  }
}

export function buildBreadcrumbSchema(breadcrumbs: BreadcrumbItem[]): JsonLdEntry {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  }
}

export function buildWebApplicationSchema({
  name,
  url,
  inLanguage,
  description,
  featureList,
}: WebApplicationSchemaInput): JsonLdEntry {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    url,
    inLanguage,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript. Runs locally in a modern web browser.",
    isAccessibleForFree: true,
    license: PLAYBACK_STATS_MIT_LICENSE_URL,
    sameAs: [PLAYBACK_STATS_GITHUB_URL],
    description,
    featureList,
    publisher: {
      "@type": "Organization",
      name: "Playback Stats",
      url: PLAYBACK_STATS_SITE_URL,
      sameAs: [PLAYBACK_STATS_GITHUB_URL],
    },
    offers: [
      {
        "@type": "Offer",
        name: "Core Analyzer",
        price: "0",
        priceCurrency: "USD",
        description: "Free browser-local analysis, core charts, Top 10 rankings, Story Recap, and base DNA Poster export.",
      },
      {
        "@type": "Offer",
        name: "Recap Plus (30-Day Pass)",
        price: "3.99",
        priceCurrency: "USD",
        description:
          "Optional one-time unlock (no subscription) across all supported Playback Stats analyzers (YouTube, YouTube Music, Spotify, TikTok, and Apple Music) for Top 100 vault search, watermark-free share cards, animated Story videos, full AI diagnosis, and cleaned CSV exports.",
      },
    ],
  }
}

export function buildGuideStructuredData({
  url,
  headline,
  description,
  inLanguage = "en",
  imagePath = "/og-youtube.jpg",
  breadcrumbs,
  faqs,
  video,
}: GuideStructuredDataInput): JsonLdEntry[] {
  const organizationRef = {
    "@type": "Organization",
    name: "Playback Stats",
    url: PLAYBACK_STATS_SITE_URL,
    sameAs: [PLAYBACK_STATS_GITHUB_URL],
  }
  const entries: JsonLdEntry[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline,
      description,
      inLanguage,
      mainEntityOfPage: url,
      image: `${PLAYBACK_STATS_SITE_URL}${imagePath}`,
      author: organizationRef,
      publisher: organizationRef,
    },
    buildBreadcrumbSchema(breadcrumbs),
  ]

  if (faqs && faqs.length > 0) {
    entries.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    })
  }

  if (video) {
    entries.push({
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: video.name,
      description: video.description,
      thumbnailUrl: video.thumbnailUrl,
      uploadDate: video.uploadDate,
      duration: video.duration,
      embedUrl: video.embedUrl,
    })
  }

  return entries
}

export function normalizeJsonLdEntries(data: JsonLdEntry | JsonLdEntry[]): JsonLdEntry[] {
  return Array.isArray(data) ? data : [data]
}

export function serializeJsonLdEntry(entry: JsonLdEntry): string {
  return JSON.stringify(entry).replace(/</g, "\\u003c")
}
