const SESSION_CACHE_PREFIX = "ps:am-art:v2:"
const LOOKUP_TIMEOUT_MS = 7000
const BATCH_SIZE = 40

const memoryCache = new Map<string, string | null>()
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

export function resizeAppleArtworkUrl(url: string, size: 300 | 600 = 300): string {
  if (!isTrustedAppleArtworkUrl(url)) return url
  return url.replace(/\/\d+x\d+bb\.(jpg|png|webp)$/i, `/${size}x${size}bb.jpg`)
}

export function storefrontToCountryCode(storefront?: string): string {
  if (!storefront) return "us"
  const key = storefront.trim().toLowerCase()
  return STOREFRONT_COUNTRY_MAP[key] ?? "us"
}

function readSessionCache(trackId: string): string | undefined {
  if (typeof window === "undefined") return undefined
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${trackId}`)
    if (!raw) return undefined
    return isTrustedAppleArtworkUrl(raw) ? raw : undefined
  } catch {
    return undefined
  }
}

function writeSessionCache(trackId: string, url: string): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${trackId}`, url)
  } catch {
    // Ignore private-mode storage quota errors.
  }
}

export function seedAppleMusicArtworkCache(entries: Record<string, string>): void {
  for (const [trackId, url] of Object.entries(entries)) {
    if (trackId && isTrustedAppleArtworkUrl(url)) {
      memoryCache.set(trackId, url)
    }
  }
}

export function getCachedAppleMusicArtwork(trackId: string | undefined, size: 300 | 600 = 300): string | null {
  if (!trackId) return null
  if (memoryCache.has(trackId)) {
    const cached = memoryCache.get(trackId)
    return cached ? resizeAppleArtworkUrl(cached, size) : null
  }
  const stored = readSessionCache(trackId)
  if (stored) {
    memoryCache.set(trackId, stored)
    return resizeAppleArtworkUrl(stored, size)
  }
  return null
}

async function fetchLookupBatch(ids: string[], country?: string): Promise<Map<string, string>> {
  const result = new Map<string, string>()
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
      results?: Array<{ trackId?: number | string; collectionId?: number | string; artworkUrl100?: string }>
    }
    for (const item of payload.results ?? []) {
      const rawArt = item.artworkUrl100
      if (!isTrustedAppleArtworkUrl(rawArt)) continue
      const highRes = resizeAppleArtworkUrl(rawArt, 600)
      if (item.trackId !== undefined) result.set(String(item.trackId), highRes)
      if (item.collectionId !== undefined && !result.has(String(item.collectionId))) {
        result.set(String(item.collectionId), highRes)
      }
    }
  } catch {
    // Graceful fallback to monogram tiles
  } finally {
    if (timer !== null) window.clearTimeout(timer)
  }

  return result
}

/**
 * Resolves high-res album artwork URLs for a list of Apple Music numeric Track IDs
 * in ONE batched iTunes Lookup request per 40 IDs (avoiding HTTP 429 rate limits).
 */
export async function resolveAppleMusicArtworksBatch(
  rawTrackIds: readonly (string | undefined)[],
  storefront?: string,
): Promise<Record<string, string>> {
  const uniqueIds = Array.from(
    new Set(
      rawTrackIds
        .map((id) => (id ?? "").trim())
        .filter((id) => /^\d{4,16}$/.test(id)),
    ),
  )

  const resolved: Record<string, string> = {}
  const missing: string[] = []

  for (const id of uniqueIds) {
    const cached = getCachedAppleMusicArtwork(id, 600)
    if (cached) {
      resolved[id] = cached
    } else if (!memoryCache.has(id)) {
      missing.push(id)
    }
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
        const stillMissing = slice.filter((id) => !primary.has(id))
        const fallback =
          stillMissing.length > 0 && country !== "us" ? await fetchLookupBatch(stillMissing, "us") : new Map<string, string>()

        for (const id of slice) {
          const url = primary.get(id) ?? fallback.get(id) ?? null
          memoryCache.set(id, url)
          if (url) writeSessionCache(id, url)
        }
      })().finally(() => {
        inflightBatches.delete(batchKey)
      })
      inflightBatches.set(batchKey, inflight)
    }
    await inflight
  }

  for (const id of uniqueIds) {
    const url = memoryCache.get(id)
    if (url) resolved[id] = url
  }
  return resolved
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
