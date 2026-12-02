interface JsonLdProps {
  data: Record<string, unknown> | Array<Record<string, unknown>>
}

interface GuideStructuredDataInput {
  url: string
  headline: string
  description: string
  inLanguage?: string
  imagePath?: string
  breadcrumbs: Array<{ name: string; url: string }>
  faqs?: Array<{ question: string; answer: string }>
}

export function buildGuideStructuredData({
  url,
  headline,
  description,
  inLanguage = "en",
  imagePath = "/og-youtube.jpg",
  breadcrumbs,
  faqs,
}: GuideStructuredDataInput): Array<Record<string, unknown>> {
  const entries: Array<Record<string, unknown>> = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline,
      description,
      inLanguage,
      mainEntityOfPage: url,
      image: `https://playbackstats.com${imagePath}`,
      author: { "@type": "Organization", name: "Playback Stats", url: "https://playbackstats.com" },
      publisher: { "@type": "Organization", name: "Playback Stats", url: "https://playbackstats.com" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    },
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

  return entries
}

export default function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}
