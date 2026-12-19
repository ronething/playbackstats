import type { TikTokAnalysisRange, TikTokDataset } from "@/lib/tiktok-analysis"

export interface InMemoryTikTokSession {
  dataset: TikTokDataset
  range?: TikTokAnalysisRange
  isSample?: boolean
  sampleVariant?: "heavy" | "lurker"
}

let activeTikTokSession: InMemoryTikTokSession | null = null

export function setTikTokDatasetSession(session: InMemoryTikTokSession): void {
  activeTikTokSession = session
}

export function consumeTikTokDatasetSession(): InMemoryTikTokSession | null {
  const session = activeTikTokSession
  activeTikTokSession = null
  return session
}
