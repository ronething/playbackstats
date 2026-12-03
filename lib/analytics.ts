export type AnalyticsPropertyValue = string | number | boolean

export type AnalyticsProperties = Record<string, AnalyticsPropertyValue | undefined>

declare global {
  interface Window {
    __RYBBIT_OPTOUT__?: boolean
    rybbit?: {
      event?: (name: string, data?: Record<string, AnalyticsPropertyValue>) => void
    }
  }
}

function isProductionAnalyticsHost(): boolean {
  if (typeof window === "undefined") return false
  if (window.__RYBBIT_OPTOUT__) return false
  const host = window.location.hostname
  return host === "playbackstats.com" || host.endsWith(".playbackstats.com")
}

/**
 * Sends an aggregate UI telemetry event to Rybbit when available.
 * Callers must only pass non-sensitive UI metadata (never history contents,
 * video/track titles, channel/artist names, or user-entered signature text).
 */
export function trackEvent(name: string, properties?: AnalyticsProperties): void {
  if (!isProductionAnalyticsHost()) return
  const rybbitEvent = window.rybbit?.event
  if (typeof rybbitEvent !== "function") return

  try {
    if (!properties) {
      rybbitEvent(name)
      return
    }
    const cleanProps: Record<string, AnalyticsPropertyValue> = {}
    for (const [key, value] of Object.entries(properties)) {
      if (value !== undefined) cleanProps[key] = value
    }
    rybbitEvent(name, cleanProps)
  } catch {
    // Ignore third-party tracker errors so UI actions are never blocked.
  }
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
