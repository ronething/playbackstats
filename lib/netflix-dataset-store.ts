import type { NetflixAnalysisRange, NetflixDataset } from "./netflix-analysis"

export interface InMemoryNetflixSession {
  dataset: NetflixDataset
  range: NetflixAnalysisRange
  isSample: boolean
}

let pendingSession: InMemoryNetflixSession | null = null

export function setNetflixDatasetSession(session: InMemoryNetflixSession | null): void {
  pendingSession = session
}

export function consumeNetflixDatasetSession(): InMemoryNetflixSession | null {
  const current = pendingSession
  pendingSession = null
  return current
}
