import type { Locale } from "@/lib/i18n"
import type { YoutubeDataset } from "@/lib/youtube-analysis"
import type { YoutubeInputFormat } from "@/lib/youtube-import"

export type PendingYoutubeSource = "fresh_upload" | "checkout_restore" | "session_resume"

export interface InMemoryYoutubeSession {
  dataset: YoutubeDataset
  inputFormat: YoutubeInputFormat
  locale?: Locale
  isSample?: boolean
}

export interface PersistedYoutubeSession extends InMemoryYoutubeSession {
  restoreSource?: PendingYoutubeSource
}

export function resolvePendingYoutubeSource(
  session: Pick<PersistedYoutubeSession, "restoreSource">,
): PendingYoutubeSource {
  if (session.restoreSource === "fresh_upload") return "fresh_upload"
  if (session.restoreSource === "session_resume") return "session_resume"
  return "checkout_restore"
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
