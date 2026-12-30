import type {
  BenchmarkRequest,
  GlobalPercentileBadge,
  OrbitSnapshotPayload,
  ViralPlatform,
} from "./viral-schema.ts"

export interface ResolvedAvatarMeta {
  avatarUrl?: string
  handle?: string
}

export interface PublishedShareLink {
  slug: string
  path: string
  url: string
  ogImageUrl: string
  deleteToken: string
  expiresAt: number
}

const DELETE_TOKEN_STORAGE_PREFIX = "ps:share-del:v1:"

export function saveShareDeleteToken(slug: string, token: string): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(`${DELETE_TOKEN_STORAGE_PREFIX}${slug}`, token)
  } catch {
    // Ignore private browsing storage errors.
  }
}

export function clearShareDeleteToken(slug: string): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(`${DELETE_TOKEN_STORAGE_PREFIX}${slug}`)
  } catch {
    // Ignore storage errors.
  }
}

export async function resolveOrbitAvatars(input: {
  platform: ViralPlatform
  items: Array<{ key: string; name: string; channelId?: string; trackUri?: string }>
  signal?: AbortSignal
}): Promise<Record<string, ResolvedAvatarMeta>> {
  if (input.items.length === 0) return {}
  try {
    const res = await fetch("/api/meta/avatars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform: input.platform,
        items: input.items.slice(0, 50),
      }),
      signal: input.signal,
    })
    if (!res.ok) return {}
    const data = (await res.json()) as { avatars?: Record<string, ResolvedAvatarMeta> }
    return data.avatars ?? {}
  } catch {
    return {}
  }
}

export async function fetchGlobalBenchmarks(
  input: BenchmarkRequest,
  signal?: AbortSignal,
): Promise<{ badges: GlobalPercentileBadge[]; highlight: GlobalPercentileBadge | null }> {
  try {
    const res = await fetch("/api/benchmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal,
    })
    if (!res.ok) return { badges: [], highlight: null }
    const data = (await res.json()) as {
      badges?: GlobalPercentileBadge[]
      highlight?: GlobalPercentileBadge | null
    }
    return {
      badges: data.badges ?? [],
      highlight: data.highlight ?? null,
    }
  } catch {
    return { badges: [], highlight: null }
  }
}

export async function publishOrbitShareLink(
  payload: OrbitSnapshotPayload,
): Promise<PublishedShareLink> {
  const res = await fetch("/api/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "orbit", payload }),
  })
  const data = (await res.json().catch(() => ({}))) as Partial<PublishedShareLink> & {
    error?: string
  }
  if (!res.ok || !data.slug || !data.url || !data.deleteToken) {
    throw new Error(data.error || "Could not create share link")
  }
  saveShareDeleteToken(data.slug, data.deleteToken)
  return data as PublishedShareLink
}

export async function deleteOrbitShareLink(slug: string, deleteToken: string): Promise<boolean> {
  const res = await fetch(`/api/share/${encodeURIComponent(slug)}`, {
    method: "DELETE",
    headers: { "x-delete-token": deleteToken },
  })
  if (res.ok) {
    clearShareDeleteToken(slug)
    return true
  }
  return false
}
