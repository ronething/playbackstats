export const ORDER_ATTR_COOKIE_NAME = "order_attr"
export const ORDER_ATTR_STORAGE_KEY = "playbackstats:order_attr:v1"
export const ORDER_ATTR_MAX_AGE_SECONDS = 30 * 24 * 60 * 60

export interface OrderAttribution {
  first_source: string
  first_medium: string
  first_campaign?: string
  first_entry_path: string
  first_referrer?: string
  click_id?: string
}

const CLICK_ID_PARAMS: ReadonlyArray<{ key: string; defaultSource: string }> = [
  { key: "gclid", defaultSource: "google" },
  { key: "gbraid", defaultSource: "google" },
  { key: "wbraid", defaultSource: "google" },
  { key: "msclkid", defaultSource: "bing" },
]

/**
 * Strips dirty Markdown/HTML copy-paste tails (e.g. `"chatgpt.com)Playback"` -> `"chatgpt.com"`,
 * `"chatgpt.com)"` -> `"chatgpt.com"`) and trailing slashes (`"ainews247.org/"` -> `"ainews247.org"`).
 */
export function sanitizeUtmValue(
  raw: string | null | undefined,
  options?: { lowercase?: boolean; stripProtocol?: boolean; maxLength?: number },
): string | undefined {
  if (typeof raw !== "string") return undefined
  let cleaned = raw
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .trim()
    .replace(/^[\s"'`“”‘’<]+/, "")

  if (!cleaned) return undefined

  if (options?.stripProtocol) {
    cleaned = cleaned.replace(/^https?:\/\//i, "").replace(/^\/+/, "")
  }

  let parenDepth = 0
  let bracketDepth = 0
  let braceDepth = 0
  let cutIndex = cleaned.length

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i]
    if (ch === "(") {
      parenDepth += 1
    } else if (ch === ")") {
      if (parenDepth === 0) {
        cutIndex = i
        break
      }
      parenDepth -= 1
    } else if (ch === "[") {
      bracketDepth += 1
    } else if (ch === "]") {
      if (bracketDepth === 0) {
        cutIndex = i
        break
      }
      bracketDepth -= 1
    } else if (ch === "{") {
      braceDepth += 1
    } else if (ch === "}") {
      if (braceDepth === 0) {
        cutIndex = i
        break
      }
      braceDepth -= 1
    } else if (
      ch === "<" ||
      ch === ">" ||
      ch === '"' ||
      ch === "'" ||
      ch === "`" ||
      ch === "“" ||
      ch === "”" ||
      ch === "‘" ||
      ch === "’"
    ) {
      cutIndex = i
      break
    }
  }

  cleaned = cleaned
    .slice(0, cutIndex)
    .replace(/[([{\/\\,;.!?]+$/g, "")
    .trim()

  if (!cleaned) return undefined
  if (options?.lowercase) {
    cleaned = cleaned.toLowerCase()
  }
  return cleaned.slice(0, options?.maxLength ?? 120)
}

export function sanitizeUtmSource(raw: string | null | undefined): string | undefined {
  return sanitizeUtmValue(raw, { lowercase: true, stripProtocol: true, maxLength: 100 })
}

export function sanitizeUtmMedium(raw: string | null | undefined): string | undefined {
  return sanitizeUtmValue(raw, { lowercase: true, maxLength: 80 })
}

export function sanitizeUtmCampaign(raw: string | null | undefined): string | undefined {
  return sanitizeUtmValue(raw, { maxLength: 120 })
}

export function sanitizeClickId(raw: string | null | undefined): string | undefined {
  return sanitizeUtmValue(raw, { maxLength: 160 })
}

export function normalizeEntryPath(raw: string | null | undefined): string {
  if (typeof raw !== "string") return "/"
  const trimmed = raw.trim()
  if (!trimmed) return "/"

  let pathname = trimmed
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      pathname = new URL(trimmed).pathname
    } catch {
      return "/"
    }
  } else if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/"
  }

  const withoutQuery = pathname.split("?")[0]?.split("#")[0] || "/"
  const collapsed = withoutQuery.replace(/\/{2,}/g, "/")
  const normalized = collapsed.length > 1 ? collapsed.replace(/\/+$/, "") : "/"
  return (normalized || "/").slice(0, 200)
}

function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/\.$/, "").replace(/^www\./, "")
}

function matchesDomain(normalizedHost: string, domain: string): boolean {
  return normalizedHost === domain || normalizedHost.endsWith(`.${domain}`)
}

/**
 * Excludes internal hosts, payment gateways, and OAuth/export portals from
 * overwriting or polluting first-touch acquisition attribution.
 */
export function isIgnoredAttributionHost(rawHost: string | null | undefined, currentHost?: string): boolean {
  if (typeof rawHost !== "string") return true
  const host = normalizeHost(rawHost)
  if (!host) return true

  if (currentHost && host === normalizeHost(currentHost)) return true

  // Internal & local preview hosts
  if (
    matchesDomain(host, "playbackstats.com") ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".workers.dev") ||
    host.endsWith(".pages.dev")
  ) {
    return true
  }

  // Payment gateways
  if (
    host === "anyway" ||
    matchesDomain(host, "anyway.sh") ||
    matchesDomain(host, "anyway.com") ||
    host === "waffo" ||
    matchesDomain(host, "waffo.ai") ||
    matchesDomain(host, "waffo.com") ||
    matchesDomain(host, "waffopay.com") ||
    matchesDomain(host, "stripe.com") ||
    matchesDomain(host, "stripe.network") ||
    matchesDomain(host, "dodopayments.com") ||
    matchesDomain(host, "paypal.com") ||
    matchesDomain(host, "paypalobjects.com") ||
    matchesDomain(host, "checkout.com")
  ) {
    return true
  }

  // OAuth & data-export portals
  if (
    host === "accounts.google.com" ||
    host === "myaccount.google.com" ||
    host === "takeout.google.com" ||
    host === "accounts.spotify.com" ||
    host === "appleid.apple.com" ||
    host === "privacy.apple.com" ||
    host === "login.live.com" ||
    host === "login.microsoftonline.com" ||
    matchesDomain(host, "auth0.com")
  ) {
    return true
  }

  return false
}

function classifyExternalReferrer(
  rawReferrer: string | null | undefined,
  currentHost?: string,
): { source: string; medium: "organic" | "referral"; cleanReferrer: string } | null {
  if (typeof rawReferrer !== "string" || !rawReferrer.trim()) return null
  let parsed: URL
  try {
    parsed = new URL(rawReferrer.trim())
  } catch {
    return null
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null
  if (isIgnoredAttributionHost(parsed.hostname, currentHost)) return null

  const host = normalizeHost(parsed.hostname)
  const cleanReferrer = `${parsed.origin}${parsed.pathname}`.slice(0, 240)

  if (/^(search\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) {
    return { source: "google", medium: "organic", cleanReferrer }
  }
  if (matchesDomain(host, "bing.com")) {
    return { source: "bing", medium: "organic", cleanReferrer }
  }
  if (matchesDomain(host, "duckduckgo.com")) {
    return { source: "duckduckgo", medium: "organic", cleanReferrer }
  }
  if (matchesDomain(host, "search.yahoo.com") || /^yahoo\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) {
    return { source: "yahoo", medium: "organic", cleanReferrer }
  }
  if (/^yandex\.[a-z]{2,3}$/.test(host)) {
    return { source: "yandex", medium: "organic", cleanReferrer }
  }
  if (matchesDomain(host, "baidu.com")) {
    return { source: "baidu", medium: "organic", cleanReferrer }
  }
  if (matchesDomain(host, "ecosia.org")) {
    return { source: "ecosia", medium: "organic", cleanReferrer }
  }
  if (host === "search.brave.com") {
    return { source: "brave", medium: "organic", cleanReferrer }
  }

  return { source: host, medium: "referral", cleanReferrer }
}

export function sanitizeOrderAttribution(raw: unknown): OrderAttribution | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>

  const rawSource =
    typeof record.first_source === "string"
      ? record.first_source
      : typeof record.utm_source === "string"
        ? record.utm_source
        : undefined
  const rawMedium =
    typeof record.first_medium === "string"
      ? record.first_medium
      : typeof record.utm_medium === "string"
        ? record.utm_medium
        : undefined
  const rawCampaign =
    typeof record.first_campaign === "string"
      ? record.first_campaign
      : typeof record.utm_campaign === "string"
        ? record.utm_campaign
        : undefined
  const rawEntryPath =
    typeof record.first_entry_path === "string"
      ? record.first_entry_path
      : typeof record.entry_path === "string"
        ? record.entry_path
        : undefined
  const rawReferrer =
    typeof record.first_referrer === "string"
      ? record.first_referrer
      : typeof record.initial_referrer === "string"
        ? record.initial_referrer
        : typeof record.referrer === "string"
          ? record.referrer
          : undefined
  const rawClickId = typeof record.click_id === "string" ? record.click_id : undefined

  const sourceCandidate = sanitizeUtmSource(rawSource)
  const firstSource =
    sourceCandidate && (sourceCandidate === "direct" || !isIgnoredAttributionHost(sourceCandidate))
      ? sourceCandidate
      : "direct"
  const firstMedium = sanitizeUtmMedium(rawMedium) || (firstSource === "direct" ? "direct" : "referral")
  const firstCampaign = sanitizeUtmCampaign(rawCampaign)
  const firstEntryPath = normalizeEntryPath(rawEntryPath)
  const clickId = sanitizeClickId(rawClickId)

  let firstReferrer: string | undefined
  if (rawReferrer) {
    const classified = classifyExternalReferrer(rawReferrer)
    if (classified) {
      firstReferrer = classified.cleanReferrer
    }
  }

  if (!rawSource && !rawEntryPath && !firstCampaign && !clickId && !firstReferrer) {
    return null
  }

  return {
    first_source: firstSource,
    first_medium: firstMedium,
    ...(firstCampaign ? { first_campaign: firstCampaign } : {}),
    first_entry_path: firstEntryPath,
    ...(firstReferrer ? { first_referrer: firstReferrer } : {}),
    ...(clickId ? { click_id: clickId } : {}),
  }
}

export function resolveOrderAttribution(
  existingRaw: OrderAttribution | null | undefined,
  incoming: {
    url: string | URL
    referrer?: string | null
    currentHost?: string
  },
): OrderAttribution {
  const existing = existingRaw ? sanitizeOrderAttribution(existingRaw) : null
  const parsedUrl = typeof incoming.url === "string" ? new URL(incoming.url, "https://playbackstats.com") : incoming.url
  const currentHost = incoming.currentHost ?? parsedUrl.hostname
  const entryPath = normalizeEntryPath(parsedUrl.pathname)

  const rawUtmSource = sanitizeUtmSource(parsedUrl.searchParams.get("utm_source"))
  const utmSource =
    rawUtmSource && !isIgnoredAttributionHost(rawUtmSource, currentHost) ? rawUtmSource : undefined
  const utmMedium = sanitizeUtmMedium(parsedUrl.searchParams.get("utm_medium"))
  const utmCampaign = sanitizeUtmCampaign(parsedUrl.searchParams.get("utm_campaign"))

  let clickId: string | undefined
  let clickDefaultSource: string | undefined
  for (const candidate of CLICK_ID_PARAMS) {
    const value = sanitizeClickId(parsedUrl.searchParams.get(candidate.key))
    if (value) {
      clickId = value
      clickDefaultSource = candidate.defaultSource
      break
    }
  }

  const refCode = sanitizeUtmValue(parsedUrl.searchParams.get("r"), { lowercase: true, maxLength: 32 })
  const isQrReferral = refCode === "qr"

  const hasExplicitUtmOrClick = Boolean(utmSource || utmMedium || utmCampaign || clickId)
  const hasExplicitCampaignSignal = hasExplicitUtmOrClick || isQrReferral
  const refInfo = classifyExternalReferrer(incoming.referrer, currentHost)

  let next: OrderAttribution
  if (hasExplicitUtmOrClick) {
    const firstSource = utmSource || clickDefaultSource || refInfo?.source || "direct"
    const firstMedium = utmMedium || (clickId ? "cpc" : "utm")
    next = {
      first_source: firstSource,
      first_medium: firstMedium,
      ...(utmCampaign ? { first_campaign: utmCampaign } : {}),
      first_entry_path: entryPath,
      ...(refInfo?.cleanReferrer ? { first_referrer: refInfo.cleanReferrer } : {}),
      ...(clickId ? { click_id: clickId } : {}),
    }
  } else if (isQrReferral) {
    next = {
      first_source: "circle_qr",
      first_medium: "qr",
      first_campaign: entryPath.startsWith("/s/") ? "shared_circle_qr" : "circle_png_qr",
      first_entry_path: entryPath,
      ...(refInfo?.cleanReferrer ? { first_referrer: refInfo.cleanReferrer } : {}),
    }
  } else if (refInfo) {
    next = {
      first_source: refInfo.source,
      first_medium: refInfo.medium,
      first_entry_path: entryPath,
      first_referrer: refInfo.cleanReferrer,
    }
  } else {
    next = {
      first_source: "direct",
      first_medium: "direct",
      first_entry_path: entryPath,
    }
  }

  if (!existing) {
    return next
  }

  const existingIsDirect =
    existing.first_source === "direct" && !existing.first_campaign && !existing.click_id

  // Preserve non-direct first-touch snapshot unconditionally
  if (!existingIsDirect) {
    return {
      ...existing,
      first_entry_path: existing.first_entry_path || entryPath,
    }
  }

  // Allow upgrading an earlier direct visit when explicit UTM or ad click_id arrives,
  // while preserving the original landing entry path.
  if (hasExplicitCampaignSignal && next.first_source !== "direct") {
    return {
      first_source: next.first_source,
      first_medium: next.first_medium,
      ...(next.first_campaign ? { first_campaign: next.first_campaign } : {}),
      first_entry_path: existing.first_entry_path || entryPath,
      ...((existing.first_referrer || next.first_referrer)
        ? { first_referrer: existing.first_referrer || next.first_referrer }
        : {}),
      ...(next.click_id ? { click_id: next.click_id } : {}),
    }
  }

  return existing
}

export function mergeOrderAttribution(
  primary: OrderAttribution | null | undefined,
  fallback: OrderAttribution | null | undefined,
): OrderAttribution | null {
  if (!primary) return fallback ?? null
  if (!fallback) return primary

  const primaryIsDirect =
    primary.first_source === "direct" && !primary.first_campaign && !primary.click_id
  const fallbackIsDirect =
    fallback.first_source === "direct" && !fallback.first_campaign && !fallback.click_id

  if (primaryIsDirect && !fallbackIsDirect) {
    return {
      ...fallback,
      first_entry_path: primary.first_entry_path || fallback.first_entry_path,
    }
  }
  return primary
}

export function parseOrderAttrCookie(rawValue: string | null | undefined): OrderAttribution | null {
  if (typeof rawValue !== "string" || !rawValue.trim()) return null
  const trimmed = rawValue.trim()
  for (const candidate of [trimmed, (() => {
    try {
      return decodeURIComponent(trimmed)
    } catch {
      return ""
    }
  })()]) {
    if (!candidate) continue
    try {
      const parsed = JSON.parse(candidate) as unknown
      const sanitized = sanitizeOrderAttribution(parsed)
      if (sanitized) return sanitized
    } catch {
      // Try next decoding strategy
    }
  }
  return null
}

export function serializeOrderAttrCookie(attr: OrderAttribution, secure = false): string {
  const encoded = encodeURIComponent(JSON.stringify(attr))
  return `${ORDER_ATTR_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${ORDER_ATTR_MAX_AGE_SECONDS}; SameSite=Lax${secure ? "; Secure" : ""}`
}

export function buildGatewayAttributionMetadata(
  attr: OrderAttribution | null | undefined,
): Record<string, string> {
  if (!attr) return {}
  const meta: Record<string, string> = {}
  if (attr.first_source) meta.utm_source = attr.first_source.slice(0, 100)
  if (attr.first_medium) meta.utm_medium = attr.first_medium.slice(0, 80)
  if (attr.first_campaign) meta.utm_campaign = attr.first_campaign.slice(0, 120)
  if (attr.first_entry_path) meta.entry_path = attr.first_entry_path.slice(0, 160)
  if (attr.first_referrer) meta.referrer = attr.first_referrer.slice(0, 200)
  return meta
}

function readBrowserCookie(name: string): string | null {
  if (typeof document === "undefined" || typeof document.cookie !== "string") return null
  const prefix = `${name}=`
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length)
    }
  }
  return null
}

export function getStoredOrderAttribution(): OrderAttribution | null {
  if (typeof window === "undefined") return null
  const fromCookie = parseOrderAttrCookie(readBrowserCookie(ORDER_ATTR_COOKIE_NAME))
  let fromStorage: OrderAttribution | null = null
  try {
    const raw = window.localStorage.getItem(ORDER_ATTR_STORAGE_KEY)
    if (raw) {
      fromStorage = sanitizeOrderAttribution(JSON.parse(raw))
    }
  } catch {
    // Ignore storage access errors
  }
  return mergeOrderAttribution(fromCookie, fromStorage)
}

export function persistBrowserOrderAttribution(attr: OrderAttribution): void {
  if (typeof window === "undefined") return
  try {
    const isSecure = window.location?.protocol === "https:"
    if (typeof document !== "undefined") {
      document.cookie = serializeOrderAttrCookie(attr, isSecure)
    }
  } catch {
    // Ignore cookie errors
  }
  try {
    window.localStorage.setItem(ORDER_ATTR_STORAGE_KEY, JSON.stringify(attr))
  } catch {
    // Ignore storage quota errors
  }
}

export function captureBrowserOrderAttribution(): OrderAttribution | null {
  if (typeof window === "undefined") return null
  const existing = getStoredOrderAttribution()
  const resolved = resolveOrderAttribution(existing, {
    url: window.location.href,
    referrer: typeof document !== "undefined" ? document.referrer : "",
    currentHost: window.location.hostname,
  })
  persistBrowserOrderAttribution(resolved)
  return resolved
}
