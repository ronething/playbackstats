import type { PlusPreviewRankItem } from "./recap-plus-i18n.ts"
import { buildSpotifySearchUrl, buildSpotifyTrackLinks } from "./spotify-links.ts"
import { getSafeYoutubeExternalUrl } from "./youtube-thumbnails.ts"

export interface VaultPreviewCandidate {
  rank: number
  title: string
  firstDate?: string
}

export function splitObscuredName(name: string): { prefix: string; rest: string } {
  const trimmed = name.trim()
  if (trimmed.length <= 3) {
    return { prefix: trimmed.slice(0, 1), rest: `${trimmed.slice(1)}••••` }
  }
  const revealCount = Math.min(4, Math.max(2, Math.floor(trimmed.length * 0.25)))
  return {
    prefix: trimmed.slice(0, revealCount),
    rest: trimmed.slice(revealCount),
  }
}

export function buildVaultPreviewItems(
  items: ReadonlyArray<VaultPreviewCandidate>,
  startIndex = 0,
  limit = 3,
): PlusPreviewRankItem[] {
  const safeStart = Math.max(0, startIndex)
  return items.slice(safeStart, safeStart + limit).map((item) => {
    const obscured = splitObscuredName(item.title)
    return {
      rank: item.rank,
      prefix: obscured.prefix,
      rest: obscured.rest,
      meta: item.firstDate ? item.firstDate.slice(0, 4) : undefined,
    }
  })
}

export function buildYoutubeVaultExternalUrl(videoId: string | undefined): string | undefined {
  return getSafeYoutubeExternalUrl(videoId) ?? undefined
}

export function buildSpotifyVaultExternalUrl(
  trackUri: string | undefined,
  trackName: string,
  artistName: string,
): string | undefined {
  return (
    buildSpotifyTrackLinks(trackUri)?.spotifyUrl ??
    buildSpotifySearchUrl(trackName, artistName) ??
    undefined
  )
}
