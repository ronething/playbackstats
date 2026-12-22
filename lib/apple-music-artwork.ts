const SESSION_CACHE_PREFIX = "ps:am-cat:v4:"
const LOOKUP_TIMEOUT_MS = 7000
const BATCH_SIZE = 40

export interface AppleMusicCatalogItem {
  artworkUrl?: string
  previewUrl?: string
  appleMusicUrl?: string
  trackName?: string
}

const catalogCache = new Map<string, AppleMusicCatalogItem>()
const catalogFetchedIds = new Set<string>()
const inflightBatches = new Map<string, Promise<void>>()
const bitmapCache = new Map<string, Promise<HTMLImageElement | null>>()

const STOREFRONT_COUNTRY_MAP: Record<string, string> = {
  "united states": "us",
  usa: "us",
  us: "us",
  china: "cn",
  "china mainland": "cn",
  cn: "cn",
  "hong kong": "hk",
  taiwan: "tw",
  japan: "jp",
  germany: "de",
  france: "fr",
  spain: "es",
  "united kingdom": "gb",
  uk: "gb",
  canada: "ca",
  australia: "au",
  "korea, republic of": "kr",
  "south korea": "kr",
  italy: "it",
  netherlands: "nl",
  brazil: "br",
  mexico: "mx",
  singapore: "sg",
}

export function isTrustedAppleArtworkUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string") return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") return false
    const host = parsed.hostname.toLowerCase()
    return host === "mzstatic.com" || host.endsWith(".mzstatic.com")
  } catch {
    return false
  }
}

export function isTrustedApplePreviewUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string") return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") return false
    const host = parsed.hostname.toLowerCase()
    return (
      host === "audio-ssl.itunes.apple.com" ||
      host.endsWith(".itunes.apple.com") ||
      host.endsWith(".mzstatic.com")
    )
  } catch {
    return false
  }
}

export function isTrustedAppleMusicUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string") return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") return false
    const host = parsed.hostname.toLowerCase()
    return host === "music.apple.com" || host === "itunes.apple.com"
  } catch {
    return false
  }
}

export function resizeAppleArtworkUrl(url: string, size: 300 | 600 = 300): string {
  if (!isTrustedAppleArtworkUrl(url)) return url
  return url.replace(/\/\d+x\d+bb\.(jpg|png|webp)$/i, `/${size}x${size}bb.jpg`)
}

export function storefrontToCountryCode(storefront?: string): string {
  if (!storefront) return "us"
  const key = storefront.trim().toLowerCase()
  return STOREFRONT_COUNTRY_MAP[key] ?? "us"
}

export function buildAppleMusicTrackUrl(options: {
  trackId?: string
  storefront?: string
  songName?: string
  artistName?: string
  catalogUrl?: string
}): string | null {
  if (isTrustedAppleMusicUrl(options.catalogUrl)) return options.catalogUrl
  const country = storefrontToCountryCode(options.storefront)
  const cleanId = (options.trackId ?? "").trim()
  if (/^\d{4,16}$/.test(cleanId)) {
    return `https://music.apple.com/${country}/song/${cleanId}`
  }
  const query = [options.songName?.trim(), options.artistName?.trim()]
    .filter((part): part is string => Boolean(part && part.toLowerCase() !== "unknown artist"))
    .join(" ")
  if (!query) return null
  return `https://music.apple.com/${country}/search?term=${encodeURIComponent(query)}`
}

function readSessionCache(trackId: string): AppleMusicCatalogItem | undefined {
  if (typeof window === "undefined") return undefined
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${trackId}`)
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as AppleMusicCatalogItem
    const clean: AppleMusicCatalogItem = {}
    if (isTrustedAppleArtworkUrl(parsed.artworkUrl)) clean.artworkUrl = parsed.artworkUrl
    if (isTrustedApplePreviewUrl(parsed.previewUrl)) clean.previewUrl = parsed.previewUrl
    if (isTrustedAppleMusicUrl(parsed.appleMusicUrl)) clean.appleMusicUrl = parsed.appleMusicUrl
    if (typeof parsed.trackName === "string" && parsed.trackName.trim()) clean.trackName = parsed.trackName.trim()
    return clean
  } catch {
    return undefined
  }
}

function writeSessionCache(trackId: string, item: AppleMusicCatalogItem): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${trackId}`, JSON.stringify(item))
  } catch {
    // Ignore private-mode storage quota errors.
  }
}

export function seedAppleMusicArtworkCache(entries: Record<string, string>): void {
  for (const [trackId, url] of Object.entries(entries)) {
    if (trackId && isTrustedAppleArtworkUrl(url)) {
      const existing = catalogCache.get(trackId) ?? {}
      catalogCache.set(trackId, { ...existing, artworkUrl: url })
    }
  }
}

export function getCachedAppleMusicArtwork(trackId: string | undefined, size: 300 | 600 = 300): string | null {
  if (!trackId) return null
  const mem = catalogCache.get(trackId)
  if (mem?.artworkUrl) return resizeAppleArtworkUrl(mem.artworkUrl, size)
  const stored = readSessionCache(trackId)
  if (stored) {
    catalogCache.set(trackId, { ...mem, ...stored })
    catalogFetchedIds.add(trackId)
    return stored.artworkUrl ? resizeAppleArtworkUrl(stored.artworkUrl, size) : null
  }
  return null
}

async function fetchLookupBatch(ids: string[], country?: string): Promise<Map<string, AppleMusicCatalogItem>> {
  const result = new Map<string, AppleMusicCatalogItem>()
  if (typeof window === "undefined" || ids.length === 0) return result

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null
  const timer = controller ? window.setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS) : null

  try {
    const params = new URLSearchParams({ id: ids.join(",") })
    if (country) params.set("country", country)
    const response = await fetch(`https://itunes.apple.com/lookup?${params.toString()}`, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller?.signal,
    })
    if (!response.ok) return result
    const payload = (await response.json()) as {
      results?: Array<{
        trackId?: number | string
        collectionId?: number | string
        trackName?: string
        artworkUrl100?: string
        previewUrl?: string
        trackViewUrl?: string
        collectionViewUrl?: string
      }>
    }
    for (const item of payload.results ?? []) {
      const entry: AppleMusicCatalogItem = {}
      if (typeof item.trackName === "string" && item.trackName.trim()) {
        entry.trackName = item.trackName.trim()
      }
      if (isTrustedAppleArtworkUrl(item.artworkUrl100)) {
        entry.artworkUrl = resizeAppleArtworkUrl(item.artworkUrl100, 600)
      }
      if (isTrustedApplePreviewUrl(item.previewUrl)) {
        entry.previewUrl = item.previewUrl
      }
      if (isTrustedAppleMusicUrl(item.trackViewUrl)) {
        entry.appleMusicUrl = item.trackViewUrl
      } else if (isTrustedAppleMusicUrl(item.collectionViewUrl)) {
        entry.appleMusicUrl = item.collectionViewUrl
      }

      if (item.trackId !== undefined) {
        result.set(String(item.trackId), entry)
      }
      if (item.collectionId !== undefined && !result.has(String(item.collectionId))) {
        result.set(String(item.collectionId), {
          artworkUrl: entry.artworkUrl,
          appleMusicUrl: isTrustedAppleMusicUrl(item.collectionViewUrl) ? item.collectionViewUrl : entry.appleMusicUrl,
        })
      }
    }
  } catch {
    // Graceful fallback to monogram tiles and Apple Music external links
  } finally {
    if (timer !== null) window.clearTimeout(timer)
  }

  return result
}

/**
 * Resolves high-res album artwork, 30s iTunes preview URLs, and official Apple Music links
 * in ONE batched iTunes Lookup request per 40 IDs (avoiding HTTP 429 rate limits).
 */
export async function resolveAppleMusicCatalogBatch(
  rawTrackIds: readonly (string | undefined)[],
  storefront?: string,
): Promise<Record<string, AppleMusicCatalogItem>> {
  const uniqueIds = Array.from(
    new Set(
      rawTrackIds
        .map((id) => (id ?? "").trim())
        .filter((id) => /^\d{4,16}$/.test(id)),
    ),
  )

  const resolved: Record<string, AppleMusicCatalogItem> = {}
  const missing: string[] = []

  for (const id of uniqueIds) {
    if (catalogFetchedIds.has(id)) {
      const cached = catalogCache.get(id)
      if (cached) resolved[id] = cached
      continue
    }
    const stored = readSessionCache(id)
    if (stored) {
      const merged = { ...(catalogCache.get(id) ?? {}), ...stored }
      catalogCache.set(id, merged)
      catalogFetchedIds.add(id)
      resolved[id] = merged
      continue
    }
    missing.push(id)
  }

  if (missing.length === 0 || typeof window === "undefined") {
    return resolved
  }

  const country = storefrontToCountryCode(storefront)
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const slice = missing.slice(i, i + BATCH_SIZE)
    const batchKey = `${country}:${slice.join(",")}`
    let inflight = inflightBatches.get(batchKey)
    if (!inflight) {
      inflight = (async () => {
        const primary = await fetchLookupBatch(slice, country)
        const stillMissing = slice.filter((id) => !primary.has(id) || !primary.get(id)?.previewUrl)
        const fallback =
          stillMissing.length > 0 && country !== "us"
            ? await fetchLookupBatch(stillMissing, "us")
            : new Map<string, AppleMusicCatalogItem>()

        for (const id of slice) {
          const seeded = catalogCache.get(id) ?? {}
          const p = primary.get(id) ?? {}
          const f = fallback.get(id) ?? {}
          const merged: AppleMusicCatalogItem = {
            artworkUrl: p.artworkUrl ?? f.artworkUrl ?? seeded.artworkUrl,
            previewUrl: p.previewUrl ?? f.previewUrl ?? seeded.previewUrl,
            appleMusicUrl: p.appleMusicUrl ?? f.appleMusicUrl ?? seeded.appleMusicUrl,
            trackName: p.trackName ?? f.trackName ?? seeded.trackName,
          }
          catalogCache.set(id, merged)
          catalogFetchedIds.add(id)
          if (merged.artworkUrl || merged.previewUrl || merged.appleMusicUrl) {
            writeSessionCache(id, merged)
          }
        }
      })().finally(() => {
        inflightBatches.delete(batchKey)
      })
      inflightBatches.set(batchKey, inflight)
    }
    await inflight
  }

  for (const id of uniqueIds) {
    const item = catalogCache.get(id)
    if (item && (item.artworkUrl || item.previewUrl || item.appleMusicUrl)) {
      resolved[id] = item
    }
  }
  return resolved
}

export async function resolveAppleMusicArtworksBatch(
  rawTrackIds: readonly (string | undefined)[],
  storefront?: string,
): Promise<Record<string, string>> {
  const catalog = await resolveAppleMusicCatalogBatch(rawTrackIds, storefront)
  const artworks: Record<string, string> = {}
  for (const [id, item] of Object.entries(catalog)) {
    if (item.artworkUrl) artworks[id] = item.artworkUrl
  }
  return artworks
}

export function loadAppleMusicArtworkBitmap(
  rawUrl: string,
  timeoutMs = 4500,
): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined" || !isTrustedAppleArtworkUrl(rawUrl)) {
    return Promise.resolve(null)
  }
  const cached = bitmapCache.get(rawUrl)
  if (cached) return cached

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new window.Image()
    img.crossOrigin = "anonymous"
    img.decoding = "async"
    img.referrerPolicy = "no-referrer"
    const timer = window.setTimeout(() => resolve(null), timeoutMs)
    img.onload = () => {
      window.clearTimeout(timer)
      resolve(img.naturalWidth > 0 ? img : null)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      resolve(null)
    }
    img.src = rawUrl
  })
  bitmapCache.set(rawUrl, promise)
  return promise
}
