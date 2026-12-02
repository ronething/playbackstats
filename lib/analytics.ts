export type AnalyticsPropertyValue = string | number | boolean

export type AnalyticsProperties = Record<string, AnalyticsPropertyValue | undefined>

declare global {
  interface Window {
    rybbit?: {
      event?: (name: string, data?: Record<string, AnalyticsPropertyValue>) => void
    }
  }
}

/**
 * Sends an aggregate UI telemetry event to Rybbit when available.
 * Callers must only pass non-sensitive UI metadata (never history contents,
 * video/track titles, channel/artist names, or user-entered signature text).
 */
export function trackEvent(name: string, properties?: AnalyticsProperties): void {
  if (typeof window === "undefined") return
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
