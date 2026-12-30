import type { NextRequest } from "next/server"

import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { getClientIp, consumeRateLimit } from "@/lib/plus-db"
import { sha256Hex } from "@/lib/plus-token"
import {
  isTrustedAvatarImageUrl,
  metaAvatarsRequestSchema,
} from "@/lib/viral-schema"
import { getCachedMetaAvatars, upsertCachedMetaAvatars } from "@/lib/viral-store"

const MAX_CONCURRENCY = 6
const FETCH_TIMEOUT_MS = 4500

interface ResolvedAvatar {
  avatarUrl?: string
  handle?: string
}

async function runPool<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let nextIndex = 0

  async function next() {
    while (nextIndex < items.length) {
      const idx = nextIndex
      nextIndex += 1
      results[idx] = await worker(items[idx])
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => next()))
  return results
}

function normalizeHandle(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const match = /(@[A-Za-z0-9._-]{1,48})/.exec(raw)
  return match?.[1]
}

async function fetchYoutubeChannelsViaApi(
  channelIds: string[],
  apiKey: string,
): Promise<Record<string, ResolvedAvatar>> {
  const out: Record<string, ResolvedAvatar> = {}
  if (channelIds.length === 0) return out

  try {
    const url = new URL("https://www.googleapis.com/youtube/v3/channels")
    url.searchParams.set("part", "snippet")
    url.searchParams.set("id", channelIds.slice(0, 50).join(","))
    url.searchParams.set("key", apiKey)

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    })
    if (!res.ok) return out

    const data = (await res.json()) as {
      items?: Array<{
        id?: string
        snippet?: {
          customUrl?: string
          thumbnails?: {
            medium?: { url?: string }
            high?: { url?: string }
            default?: { url?: string }
          }
        }
      }>
    }

    for (const item of data.items ?? []) {
      if (!item.id) continue
      const candidate =
        item.snippet?.thumbnails?.medium?.url ||
        item.snippet?.thumbnails?.high?.url ||
        item.snippet?.thumbnails?.default?.url
      const avatarUrl = isTrustedAvatarImageUrl(candidate) ? candidate : undefined
      const handle = normalizeHandle(item.snippet?.customUrl)
      if (avatarUrl || handle) {
        out[item.id] = { avatarUrl, handle }
      }
    }
  } catch {
    // Fall back to public channel head parsing for missing entries.
  }

  return out
}

async function fetchYoutubeChannelPublic(channelId: string): Promise<ResolvedAvatar> {
  if (!/^UC[A-Za-z0-9_-]{20,30}$/.test(channelId)) return {}

  try {
    const res = await fetch(`https://www.youtube.com/channel/${encodeURIComponent(channelId)}`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    })
    if (!res.ok) return {}
    const html = await res.text()
    const ogMatch = /<meta\s+property="og:image"\s+content="([^"]+)"/i.exec(html)
    const rawAvatar = ogMatch?.[1]?.replace(/=s\d+-c-/, "=s240-c-")
    const avatarUrl = isTrustedAvatarImageUrl(rawAvatar) ? rawAvatar : undefined
    const vanityMatch = /"vanityChannelUrl":"[^"]*?(\/@[A-Za-z0-9._-]{1,48})"/i.exec(html)
    const handle = normalizeHandle(vanityMatch?.[1])
    return { avatarUrl, handle }
  } catch {
    return {}
  }
}

async function fetchSpotifyArtistPublic(
  artistName: string,
  trackUri?: string,
): Promise<ResolvedAvatar> {
  // 1. Try Deezer public artist catalog for crisp circular artist portraits (no API key needed)
  try {
    const res = await fetch(
      `https://api.deezer.com/search/artist?q=${encodeURIComponent(artistName)}&limit=1`,
      {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: { Accept: "application/json" },
      },
    )
    if (res.ok) {
      const payload = (await res.json()) as {
        data?: Array<{ name?: string; picture_medium?: string; picture_big?: string }>
      }
      const best = payload.data?.[0]
      const candidate = best?.picture_medium || best?.picture_big
      if (isTrustedAvatarImageUrl(candidate)) {
        return { avatarUrl: candidate }
      }
    }
  } catch {
    // Fall through to Spotify oEmbed cover fallback.
  }

  // 2. Fallback: Spotify public oEmbed album art if we have a representative track URI
  const trackIdMatch = /^spotify:track:([A-Za-z0-9]{22})$/.exec(trackUri ?? "")
  if (trackIdMatch) {
    try {
      const trackUrl = `https://open.spotify.com/track/${trackIdMatch[1]}`
      const res = await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(trackUrl)}`,
        { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
      )
      if (res.ok) {
        const data = (await res.json()) as { thumbnail_url?: string }
        if (isTrustedAvatarImageUrl(data.thumbnail_url)) {
          return { avatarUrl: data.thumbnail_url }
        }
      }
    } catch {
      // Return empty -> client draws crisp monogram fallback.
    }
  }

  return {}
}

export async function POST(request: NextRequest) {
  let body: unknown = null
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 })
  }

  const parsed = metaAvatarsRequestSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: "Invalid avatar lookup payload" }, { status: 400 })
  }

  const { platform, items } = parsed.data
  const cf = await getRuntimeCloudflareContext()

  if (cf.db) {
    const ipHash = (await sha256Hex(`meta-avatars:${getClientIp(request.headers)}`)).slice(0, 24)
    const rate = await consumeRateLimit(cf.db, {
      bucketKey: `meta_avatars_1h:${ipHash}`,
      limit: 60,
      windowSeconds: 3600,
    })
    if (!rate.allowed) {
      return Response.json({ error: "Rate limit exceeded" }, { status: 429 })
    }
  }

  const isYoutubeLike = platform === "youtube" || platform === "youtube-music"
  const cacheKeyFor = (item: (typeof items)[number]): string =>
    isYoutubeLike && item.channelId
      ? `yt:ch:${item.channelId}`
      : `artist:name:${item.name.toLowerCase()}`

  const cacheKeys = Array.from(new Set(items.map(cacheKeyFor)))
  const cached = await getCachedMetaAvatars(cf.db, cacheKeys)

  const avatars: Record<string, ResolvedAvatar> = {}
  const misses: Array<{ item: (typeof items)[number]; cacheKey: string }> = []

  for (const item of items) {
    const ck = cacheKeyFor(item)
    const hit = cached[ck]
    if (hit) {
      avatars[item.key] = { avatarUrl: hit.avatarUrl, handle: hit.handle }
    } else {
      misses.push({ item, cacheKey: ck })
    }
  }

  if (misses.length > 0) {
    const toCache: Record<string, ResolvedAvatar> = {}

    if (isYoutubeLike) {
      const apiKey = cf.youtubeApiKey
      const validIds = Array.from(
        new Set(
          misses
            .map((m) => m.item.channelId)
            .filter((id): id is string => Boolean(id && /^UC[A-Za-z0-9_-]{20,30}$/.test(id))),
        ),
      )

      const apiHits = apiKey ? await fetchYoutubeChannelsViaApi(validIds, apiKey) : {}
      const remainingYoutube = misses.filter((m) => {
        const cid = m.item.channelId
        if (cid && apiHits[cid]) {
          avatars[m.item.key] = apiHits[cid]
          toCache[m.cacheKey] = apiHits[cid]
          return false
        }
        return Boolean(cid && /^UC[A-Za-z0-9_-]{20,30}$/.test(cid))
      })

      await runPool(remainingYoutube, MAX_CONCURRENCY, async ({ item, cacheKey }) => {
        const resolved = await fetchYoutubeChannelPublic(item.channelId!)
        if (resolved.avatarUrl || resolved.handle) {
          avatars[item.key] = resolved
          toCache[cacheKey] = resolved
        }
      })

      // For YouTube Music artists without a channelId, fall back to Deezer artist portrait lookup
      if (platform === "youtube-music") {
        const missingArtistLookup = misses.filter((m) => !avatars[m.item.key]?.avatarUrl)
        await runPool(missingArtistLookup, 3, async ({ item, cacheKey }) => {
          const resolved = await fetchSpotifyArtistPublic(item.name)
          if (resolved.avatarUrl) {
            avatars[item.key] = resolved
            toCache[cacheKey] = resolved
          }
        })
      }
    } else {
      await runPool(misses, 3, async ({ item, cacheKey }) => {
        const resolved = await fetchSpotifyArtistPublic(item.name, item.trackUri)
        if (resolved.avatarUrl || resolved.handle) {
          avatars[item.key] = resolved
          toCache[cacheKey] = resolved
        }
      })
    }

    if (Object.keys(toCache).length > 0) {
      cf.waitUntil(upsertCachedMetaAvatars(cf.db, toCache))
    }
  }

  return Response.json(
    { avatars },
    {
      headers: {
        "Cache-Control": "private, max-age=3600",
      },
    },
  )
}
