import {
  buildGuideStructuredData,
  normalizeJsonLdEntries,
  serializeJsonLdEntry,
  type JsonLdEntry,
} from "@/lib/json-ld"

export { buildGuideStructuredData }

interface JsonLdProps {
  data: JsonLdEntry | JsonLdEntry[]
}

export default function JsonLd({ data }: JsonLdProps) {
  const entries = normalizeJsonLdEntries(data)

  return (
    <>
      {entries.map((entry, index) => {
        const schemaType = typeof entry["@type"] === "string" ? entry["@type"] : "schema"
        return (
          <script
            key={`${schemaType}-${index}`}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: serializeJsonLdEntry(entry) }}
          />
        )
      })}
    </>
  )
}
