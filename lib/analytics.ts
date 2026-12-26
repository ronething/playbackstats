export type AnalyticsPropertyValue = string | number | boolean

export type AnalyticsProperties = Record<string, AnalyticsPropertyValue | undefined>

export interface QueuedAnalyticsEvent {
  name: string
  properties?: Record<string, AnalyticsPropertyValue>
}

const MAX_QUEUED_EVENTS = 32
const FLUSH_POLL_INTERVAL_MS = 250
const MAX_FLUSH_POLL_ATTEMPTS = 60

declare global {
  interface Window {
    __RYBBIT_OPTOUT__?: boolean
    __RYBBIT_DEBUG__?: boolean
    rybbit?: {
      event?: (name: string, data?: Record<string, AnalyticsPropertyValue>) => void
    }
  }
}

const preLoadQueue: QueuedAnalyticsEvent[] = []
let flushTimer: ReturnType<typeof setInterval> | null = null
let flushAttempts = 0

export function isProductionAnalyticsHost(): boolean {
  if (typeof window === "undefined") return false
  if (window.__RYBBIT_OPTOUT__) return false
  const host = window.location.hostname
  return host === "playbackstats.com" || host.endsWith(".playbackstats.com")
}

function canTrackAnalytics(): boolean {
  if (typeof window === "undefined") return false
  return isProductionAnalyticsHost() || Boolean(window.__RYBBIT_DEBUG__)
}

function sanitizeProperties(
  properties?: AnalyticsProperties,
): Record<string, AnalyticsPropertyValue> | undefined {
  if (!properties) return undefined
  const cleanProps: Record<string, AnalyticsPropertyValue> = {}
  for (const [key, value] of Object.entries(properties)) {
    if (value !== undefined) cleanProps[key] = value
  }
  return cleanProps
}

function dispatchToRybbit(
  rybbitEvent: (name: string, data?: Record<string, AnalyticsPropertyValue>) => void,
  item: QueuedAnalyticsEvent,
): void {
  try {
    if (!item.properties) {
      rybbitEvent(item.name)
    } else {
      rybbitEvent(item.name, item.properties)
    }
  } catch {
    // Ignore third-party tracker errors so UI actions are never blocked.
  }
}

function stopFlushWatcher(): void {
  if (flushTimer !== null) {
    clearInterval(flushTimer)
    flushTimer = null
  }
  flushAttempts = 0
}

export function flushAnalyticsQueue(): number {
  if (!canTrackAnalytics()) return 0
  const rybbitEvent = window.rybbit?.event
  if (typeof rybbitEvent !== "function") return 0

  stopFlushWatcher()
  let flushed = 0
  while (preLoadQueue.length > 0) {
    const next = preLoadQueue.shift()
    if (!next) break
    dispatchToRybbit(rybbitEvent, next)
    flushed += 1
  }
  return flushed
}

function ensureFlushWatcher(): void {
  if (flushTimer !== null || typeof window === "undefined") return
  flushAttempts = 0
  flushTimer = setInterval(() => {
    flushAttempts += 1
    if (
      flushAnalyticsQueue() > 0 ||
      preLoadQueue.length === 0 ||
      flushAttempts >= MAX_FLUSH_POLL_ATTEMPTS
    ) {
      stopFlushWatcher()
    }
  }, FLUSH_POLL_INTERVAL_MS)
  const maybeNodeTimer = flushTimer as unknown as { unref?: () => void }
  if (typeof maybeNodeTimer?.unref === "function") {
    maybeNodeTimer.unref()
  }
}

export function getQueuedAnalyticsCount(): number {
  return preLoadQueue.length
}

export function resetAnalyticsQueue(): void {
  stopFlushWatcher()
  preLoadQueue.length = 0
}

/**
 * Sends an aggregate UI telemetry event to Rybbit when available, queueing up to
 * 32 early pre-load events until `window.rybbit?.event` finishes loading.
 * Callers must only pass non-sensitive UI metadata (never history contents,
 * video/track titles, channel/artist names, or user-entered signature text).
 */
export function trackEvent(name: string, properties?: AnalyticsProperties): void {
  if (!canTrackAnalytics()) return
  const cleanProps = sanitizeProperties(properties)
  const rybbitEvent = window.rybbit?.event

  if (typeof rybbitEvent === "function") {
    flushAnalyticsQueue()
    dispatchToRybbit(rybbitEvent, { name, properties: cleanProps })
    return
  }

  if (preLoadQueue.length >= MAX_QUEUED_EVENTS) {
    preLoadQueue.shift()
  }
  preLoadQueue.push({ name, properties: cleanProps })
  ensureFlushWatcher()
}

export function bucketFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0"
  const mb = bytes / (1024 * 1024)
  if (mb < 1) return "<1mb"
  if (mb < 10) return "1-10mb"
  if (mb < 50) return "10-50mb"
  if (mb <= 100) return "50-100mb"
  return ">100mb"
}

export function bucketRecordCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "0"
  if (count < 1_000) return "<1k"
  if (count < 10_000) return "1k-10k"
  if (count < 50_000) return "10k-50k"
  if (count < 200_000) return "50k-200k"
  return "200k+"
}

export function bucketDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0"
  if (ms < 500) return "<500ms"
  if (ms < 2_000) return "0.5-2s"
  if (ms < 5_000) return "2-5s"
  return "5s+"
}

export function getSafeFileExt(filename: string): string {
  const trimmed = filename.trim().toLowerCase()
  const dot = trimmed.lastIndexOf(".")
  if (dot <= 0 || dot === trimmed.length - 1) return "none"
  const ext = trimmed.slice(dot + 1)
  return /^[a-z0-9]{1,8}$/.test(ext) ? `.${ext}` : "other"
}
