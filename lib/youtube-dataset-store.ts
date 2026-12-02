import type { YoutubeDataset } from "@/lib/youtube-analysis"
import type { YoutubeInputFormat } from "@/lib/youtube-import"

export interface InMemoryYoutubeSession {
  dataset: YoutubeDataset
  inputFormat: YoutubeInputFormat
}

let activeSession: InMemoryYoutubeSession | null = null

export function setYoutubeDatasetSession(session: InMemoryYoutubeSession): void {
  activeSession = session
}

export function getYoutubeDatasetSession(): InMemoryYoutubeSession | null {
  return activeSession
}

export function clearYoutubeDatasetSession(): void {
  activeSession = null
}
