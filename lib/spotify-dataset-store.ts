import type { SpotifyAnalysisRange, SpotifyDataset } from "@/lib/spotify-analysis"

export interface InMemorySpotifySession {
  dataset: SpotifyDataset
  range?: SpotifyAnalysisRange
}

let activeSpotifySession: InMemorySpotifySession | null = null

export function setSpotifyDatasetSession(session: InMemorySpotifySession): void {
  activeSpotifySession = session
}

export function consumeSpotifyDatasetSession(): InMemorySpotifySession | null {
  const session = activeSpotifySession
  activeSpotifySession = null
  return session
}
