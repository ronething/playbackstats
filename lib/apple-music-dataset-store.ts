import type { AppleMusicAnalysisRange, AppleMusicDataset } from "./apple-music-analysis"

export interface InMemoryAppleMusicSession {
  dataset: AppleMusicDataset
  range: AppleMusicAnalysisRange
  isSample: boolean
}

let pendingSession: InMemoryAppleMusicSession | null = null

export function setAppleMusicDatasetSession(session: InMemoryAppleMusicSession | null): void {
  pendingSession = session
}

export function consumeAppleMusicDatasetSession(): InMemoryAppleMusicSession | null {
  const current = pendingSession
  pendingSession = null
  return current
}
