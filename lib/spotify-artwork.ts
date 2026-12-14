import type { SpotifyRankedAlbum, SpotifyRankedTrack } from "@/lib/spotify-analysis"

const SPOTIFY_TRACK_ID_FROM_URI = /^spotify:track:([A-Za-z0-9]{22})$/
const SPOTIFY_TRACK_ID_FROM_URL = /^https:\/\/open\.spotify\.com\/track\/([A-Za-z0-9]{22})(?:[/?#]|$)/

const SESSION_CACHE_PREFIX = "ps:sp-art:v1:"
const MAX_CONCURRENCY = 4
const OEMBED_TIMEOUT_MS = 6000

const memoryCache = new Map<string, string | null>()
const inflightRequests = new Map<string, Promise<string | null>>()
const bitmapCache = new Map<string, Promise<HTMLImageElement | null>>()

let activeFetches = 0
const pendingQueue: Array<() => void> = []

function isTrustedSpotifyImageUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string") return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") return false
    const host = parsed.hostname.toLowerCase()
    return host === "i.scdn.co" || host === "spotifycdn.com" || host.endsWith(".spotifycdn.com")
  } catch {
    return false
  }
}

export function extractSpotifyTrackId(input: string | undefined): string | null {
  if (!input) return null
  const trimmed = input.trim()
  const uriMatch = SPOTIFY_TRACK_ID_FROM_URI.exec(trimmed)
  if (uriMatch) return uriMatch[1]
  const urlMatch = SPOTIFY_TRACK_ID_FROM_URL.exec(trimmed)
  if (urlMatch) return urlMatch[1]
  return null
}

function readSessionCache(trackId: string): string | undefined {
  if (typeof window === "undefined") return undefined
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${trackId}`)
    if (!raw) return undefined
    return isTrustedSpotifyImageUrl(raw) ? raw : undefined
  } catch {
    return undefined
  }
}

function writeSessionCache(trackId: string, url: string): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${trackId}`, url)
  } catch {
    // Ignore private-browsing or quota storage failures.
  }
}

export function getCachedSpotifyTrackArtwork(input: string | undefined): string | null {
  const trackId = extractSpotifyTrackId(input)
  if (!trackId) return null
  if (memoryCache.has(trackId)) {
    return memoryCache.get(trackId) ?? null
  }
  const stored = readSessionCache(trackId)
  if (stored) {
    memoryCache.set(trackId, stored)
    return stored
  }
  return null
}

function enqueueSlot(): Promise<void> {
  if (activeFetches < MAX_CONCURRENCY) {
    activeFetches += 1
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    pendingQueue.push(() => {
      activeFetches += 1
      resolve()
    })
  })
}

function releaseSlot(): void {
  activeFetches = Math.max(0, activeFetches - 1)
  const next = pendingQueue.shift()
  if (next) next()
}

async function fetchOembedArtwork(trackId: string): Promise<string | null> {
  await enqueueSlot()
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null
  const timer =
    typeof window !== "undefined" && controller
      ? window.setTimeout(() => controller.abort(), OEMBED_TIMEOUT_MS)
      : null

  try {
    const trackUrl = `https://open.spotify.com/track/${trackId}`
    const response = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(trackUrl)}`,
      {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller?.signal,
      },
    )
    if (!response.ok) return null
    const payload = (await response.json()) as { thumbnail_url?: unknown }
    if (!isTrustedSpotifyImageUrl(payload?.thumbnail_url)) return null
    writeSessionCache(trackId, payload.thumbnail_url)
    return payload.thumbnail_url
  } catch {
    return null
  } finally {
    if (timer !== null) window.clearTimeout(timer)
    releaseSlot()
  }
}

/**
 * Resolves a public 300x300 album cover URL directly from Spotify's public oEmbed endpoint
 * in the user's browser without credentials or referrer headers.
 */
export function resolveSpotifyTrackArtwork(input: string | undefined): Promise<string | null> {
  if (typeof window === "undefined") return Promise.resolve(null)
  const trackId = extractSpotifyTrackId(input)
  if (!trackId) return Promise.resolve(null)

  const cached = getCachedSpotifyTrackArtwork(trackId ? `spotify:track:${trackId}` : undefined)
  if (cached) return Promise.resolve(cached)
  if (memoryCache.has(trackId)) return Promise.resolve(null)

  const existing = inflightRequests.get(trackId)
  if (existing) return existing

  const promise = fetchOembedArtwork(trackId).then((url) => {
    inflightRequests.delete(trackId)
    if (url) {
      memoryCache.set(trackId, url)
    }
    return url
  })
  inflightRequests.set(trackId, promise)
  return promise
}

/**
 * Resolves and decodes a CORS-enabled album cover image suitable for canvas drawing
 * (DNA Share Card collage and 9:16 Story Video export).
 */
export function loadSpotifyArtworkBitmap(
  input: string | undefined,
  timeoutMs = 5000,
): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined") return Promise.resolve(null)
  const trackId = extractSpotifyTrackId(input)
  if (!trackId) return Promise.resolve(null)

  const cached = bitmapCache.get(trackId)
  if (cached) return cached

  const promise = resolveSpotifyTrackArtwork(`spotify:track:${trackId}`).then((coverUrl) => {
    if (!coverUrl) return null
    return new Promise<HTMLImageElement | null>((resolve) => {
      const img = new window.Image()
      img.crossOrigin = "anonymous"
      img.referrerPolicy = "no-referrer"
      img.decoding = "async"
      const timer = window.setTimeout(() => resolve(null), timeoutMs)
      img.onload = () => {
        window.clearTimeout(timer)
        resolve(img.naturalWidth > 0 ? img : null)
      }
      img.onerror = () => {
        window.clearTimeout(timer)
        resolve(null)
      }
      img.src = coverUrl
    })
  })

  bitmapCache.set(trackId, promise)
  return promise
}

/**
 * Picks up to `maxCount` track URIs prioritizing distinct albums so collages and
 * artwork strips showcase visual variety rather than repeating the same album cover.
 */
export function collectDistinctSpotifyArtworkUris(
  tracks: readonly Pick<SpotifyRankedTrack, "artist" | "album" | "trackUri">[],
  albums: readonly Pick<SpotifyRankedAlbum, "artist" | "name" | "trackUri">[] = [],
  maxCount = 12,
): string[] {
  const results: string[] = []
  const seenUris = new Set<string>()
  const seenAlbums = new Set<string>()

  const pushIfUnique = (trackUri: string | undefined, artist: string, album: string | undefined) => {
    if (results.length >= maxCount || !trackUri) return
    const trackId = extractSpotifyTrackId(trackUri)
    if (!trackId) return
    const normalizedUri = `spotify:track:${trackId}`
    if (seenUris.has(normalizedUri)) return
    const albumKey = album?.trim()
      ? `${artist.trim().toLocaleLowerCase()}::${album.trim().toLocaleLowerCase()}`
      : null
    if (albumKey && seenAlbums.has(albumKey)) return
    seenUris.add(normalizedUri)
    if (albumKey) seenAlbums.add(albumKey)
    results.push(normalizedUri)
  }

  for (const album of albums) {
    pushIfUnique(album.trackUri, album.artist, album.name)
  }
  for (const track of tracks) {
    pushIfUnique(track.trackUri, track.artist, track.album)
  }

  return results
}
