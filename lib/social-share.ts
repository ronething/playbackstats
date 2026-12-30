export type SocialSharePlatform = "youtube" | "youtube-music" | "spotify" | "tiktok" | "apple-music" | "netflix"

export type SocialShareChannel =
  | "native"
  | "copy"
  | "messages"
  | "whatsapp"
  | "twitter"
  | "threads"
  | "reddit"
  | "facebook"
  | "card"

export type IntentShareChannel = "messages" | "whatsapp" | "twitter" | "threads" | "reddit" | "facebook"

const CHANNEL_QUERY_CODE: Record<SocialShareChannel, string> = {
  native: "sh",
  copy: "cp",
  messages: "sms",
  whatsapp: "wa",
  twitter: "x",
  threads: "th",
  reddit: "rd",
  facebook: "fb",
  card: "card",
}

const IN_APP_BROWSER_RE =
  /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\//i

export function isInAppBrowser(userAgent?: string): boolean {
  const ua = userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "")
  return IN_APP_BROWSER_RE.test(ua || "")
}

export function buildAttributedShareUrl(baseUrl: string, channel: SocialShareChannel): string {
  try {
    const parsed = new URL(baseUrl)
    parsed.searchParams.set("s", CHANNEL_QUERY_CODE[channel])
    return parsed.toString()
  } catch {
    const sep = baseUrl.includes("?") ? "&" : "?"
    return `${baseUrl}${sep}s=${CHANNEL_QUERY_CODE[channel]}`
  }
}

export interface ShareMessageInput {
  platform: SocialSharePlatform
  archetypeTitle?: string | null
  isSample?: boolean
}

export function buildShareMessage({
  platform,
  archetypeTitle,
  isSample = false,
}: ShareMessageInput): string {
  const safeArchetype = !isSample ? archetypeTitle?.trim() : ""
  if (platform === "spotify") {
    if (safeArchetype) {
      return `I got ${safeArchetype} on my Spotify DNA — analyzed 100% privately in my browser on Playback Stats. What does your listening history say about you?`
    }
    return "I analyzed my Spotify listening history 100% privately in my browser on Playback Stats. What does your listening DNA look like?"
  }

  if (platform === "youtube-music") {
    if (safeArchetype) {
      return `I got ${safeArchetype} on my YouTube Music DNA — analyzed 100% privately in my browser on Playback Stats. What does your listening history say about you?`
    }
    return "I analyzed my YouTube Music listening history 100% privately in my browser on Playback Stats. What does your listening DNA look like?"
  }

  if (platform === "apple-music") {
    if (safeArchetype) {
      return `I got ${safeArchetype} on my Apple Music DNA — analyzed 100% privately in my browser on Playback Stats. What does your listening history say about you?`
    }
    return "I analyzed my Apple Music listening history 100% privately in my browser on Playback Stats. What does your listening DNA look like?"
  }

  if (platform === "tiktok") {
    if (safeArchetype) {
      return `I got ${safeArchetype} on my TikTok DNA — analyzed 100% privately in my browser on Playback Stats. What does your watch history say about you?`
    }
    return "I analyzed my TikTok watch history 100% privately in my browser on Playback Stats. What does your scrolling DNA look like?"
  }

  if (platform === "netflix") {
    if (safeArchetype) {
      return `I got ${safeArchetype} on my Netflix DNA — analyzed 100% privately in my browser on Playback Stats. What does your viewing history say about you?`
    }
    return "I analyzed my Netflix viewing history 100% privately in my browser on Playback Stats. What does your Netflix DNA look like?"
  }

  if (safeArchetype) {
    return `I got ${safeArchetype} on my YouTube DNA — analyzed 100% privately in my browser on Playback Stats. What does your watch history say about you?`
  }
  return "I analyzed my YouTube watch history 100% privately in my browser on Playback Stats. What does your viewing DNA look like?"
}

export function buildChannelIntentUrl(
  channel: IntentShareChannel,
  { url, text }: { url: string; text: string },
): string {
  const enc = encodeURIComponent
  const combined = `${text} ${url}`
  switch (channel) {
    case "messages":
      return `sms:?&body=${enc(combined)}`
    case "whatsapp":
      return `https://wa.me/?text=${enc(combined)}`
    case "twitter":
      return `https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`
    case "threads":
      return `https://www.threads.net/intent/post?text=${enc(combined)}`
    case "reddit":
      return `https://www.reddit.com/submit?url=${enc(url)}&title=${enc(text)}`
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`
  }
}

export function legacyCopyText(text: string): boolean {
  if (typeof document === "undefined") return false
  const previousFocus = document.activeElement as HTMLElement | null
  const field = Object.assign(document.createElement("textarea"), { value: text })
  field.setAttribute("readonly", "")
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0;font-size:16px"
  document.body.append(field)
  field.select()
  try {
    return document.execCommand("copy")
  } catch {
    return false
  } finally {
    field.remove()
    previousFocus?.focus?.({ preventScroll: true })
  }
}
