const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

function isYoutubeHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, "")
  return (
    normalized === "youtube.com" ||
    normalized.endsWith(".youtube.com") ||
    normalized === "youtu.be"
  )
}

/**
 * Extracts the 11-character YouTube video ID from standard watch, music, shorts,
 * embed, or youtu.be URLs. Returns null for placeholder or non-video URLs.
 */
export function extractYoutubeVideoId(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null

  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return null
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null
  if (!isYoutubeHostname(parsed.hostname)) return null

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "")
  let candidate: string | null = null

  if (hostname === "youtu.be") {
    candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? null
  } else if (parsed.pathname === "/watch") {
    candidate = parsed.searchParams.get("v")
  } else if (
    parsed.pathname.startsWith("/shorts/") ||
    parsed.pathname.startsWith("/embed/") ||
    parsed.pathname.startsWith("/live/")
  ) {
    candidate = parsed.pathname.split("/").filter(Boolean)[1] ?? null
  }

  return candidate && YOUTUBE_VIDEO_ID_PATTERN.test(candidate) ? candidate : null
}

/**
 * Builds YouTube's public static thumbnail URL for a video link.
 * Defaults to 16:9 mqdefault (320x180, no letterbox bars) with optional hqdefault fallback.
 */
export function getYoutubeThumbnailUrl(
  rawUrl: string | undefined,
  quality: "mqdefault" | "hqdefault" = "mqdefault",
): string | null {
  const videoId = extractYoutubeVideoId(rawUrl)
  return videoId ? `https://i.ytimg.com/vi/${videoId}/${quality}.jpg` : null
}

/**
 * Returns the URL only when it is a valid http(s) YouTube link with a usable video ID,
 * avoiding broken anchors (such as empty watch?v= placeholders) for unavailable records.
 */
export function getSafeYoutubeExternalUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl || !extractYoutubeVideoId(rawUrl)) return null
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null
    return isYoutubeHostname(parsed.hostname) ? parsed.toString() : null
  } catch {
    return null
  }
}
