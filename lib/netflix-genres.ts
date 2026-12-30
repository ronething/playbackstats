import type { NetflixAnalysis } from "./netflix-analysis.ts"
import { NETFLIX_GENRE_CATALOG_BY_MASK } from "./netflix-genre-catalog-data.ts"

export type NetflixGenreId =
  | "drama"
  | "comedy"
  | "thriller"
  | "action"
  | "scifi"
  | "crime"
  | "documentary"
  | "romance"
  | "animation"
  | "horror"
  | "family"
  | "reality"
  | "music"
  | "sports"

export interface NetflixGenreMeta {
  bit: number
  id: NetflixGenreId
  label: string
  color: string
}

export const NETFLIX_GENRE_META: readonly NetflixGenreMeta[] = [
  { bit: 0, id: "drama", label: "Drama", color: "#E50914" },
  { bit: 1, id: "comedy", label: "Comedy", color: "#F59E0B" },
  { bit: 2, id: "thriller", label: "Thriller & Mystery", color: "#A855F7" },
  { bit: 3, id: "action", label: "Action & Adventure", color: "#F97316" },
  { bit: 4, id: "scifi", label: "Sci-Fi & Fantasy", color: "#38BDF8" },
  { bit: 5, id: "crime", label: "Crime", color: "#FB7185" },
  { bit: 6, id: "documentary", label: "Documentary", color: "#10B981" },
  { bit: 7, id: "romance", label: "Romance", color: "#EC4899" },
  { bit: 8, id: "animation", label: "Anime & Animation", color: "#818CF8" },
  { bit: 9, id: "horror", label: "Horror", color: "#DC2626" },
  { bit: 10, id: "family", label: "Kids & Family", color: "#14B8A6" },
  { bit: 11, id: "reality", label: "Reality TV", color: "#EAB308" },
  { bit: 12, id: "music", label: "Music & Musicals", color: "#C084FC" },
  { bit: 13, id: "sports", label: "Sports", color: "#22C55E" },
] as const

export interface NetflixGenreStat {
  id: NetflixGenreId
  label: string
  color: string
  sharePct: number
  hours: number
  plays: number
  titlesCount: number
  topTitles: string[]
}

export interface NetflixGenreSummary {
  genres: NetflixGenreStat[]
  matchedTitlesCount: number
  totalTitlesCount: number
  matchedWeightPct: number
  topGenre: NetflixGenreStat | null
  titleGenresByKey: Record<string, string[]>
  titleGenreMetasByKey: Record<string, NetflixGenreMeta[]>
  catalogSize: number
}

let cachedLookupMap: Map<string, number> | null = null

export function normalizeNetflixGenreKey(rawTitle: string): string {
  const nfkc = rawTitle.normalize("NFKC").trim().toLowerCase()
  if (!nfkc) return ""
  const stripped = nfkc
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
  return stripped
    .replace(/[\u2018\u2019'`]/g, "")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function getLookupMap(): Map<string, number> {
  if (cachedLookupMap) return cachedLookupMap
  const map = new Map<string, number>()
  for (const [maskStr, packed] of Object.entries(NETFLIX_GENRE_CATALOG_BY_MASK)) {
    const mask = Number(maskStr)
    if (!Number.isFinite(mask) || mask <= 0 || !packed) continue
    const titles = packed.split("|")
    for (let i = 0; i < titles.length; i += 1) {
      const key = titles[i]
      if (key) map.set(key, mask)
    }
  }
  cachedLookupMap = map
  return map
}

export function getNetflixGenreCatalogSize(): number {
  return getLookupMap().size
}

/**
 * Exact offline title lookup with safe trailing qualifier stripping (e.g. "(U.S.)", "(2022)").
 * Deliberately avoids fuzzy/substring matching to prevent false matches like "Dark" -> "Dark Winds".
 */
export function lookupNetflixTitleGenreMask(rawTitle: string): number {
  const map = getLookupMap()
  const primaryKey = normalizeNetflixGenreKey(rawTitle)
  if (!primaryKey) return 0

  const direct = map.get(primaryKey)
  if (direct) return direct

  // Safe fallback: strip trailing parenthetical country/year qualifier such as "(U.S.)" or "(2021)"
  const withoutParen = rawTitle.replace(/\s*\([^)]{1,20}\)\s*$/u, "").trim()
  if (withoutParen && withoutParen !== rawTitle) {
    const fallbackKey = normalizeNetflixGenreKey(withoutParen)
    if (fallbackKey.length >= 2) {
      const hit = map.get(fallbackKey)
      if (hit) return hit
    }
  }

  return 0
}

export function decodeNetflixGenreMask(mask: number): NetflixGenreMeta[] {
  if (!mask) return []
  const result: NetflixGenreMeta[] = []
  for (const meta of NETFLIX_GENRE_META) {
    if ((mask & (1 << meta.bit)) !== 0) {
      result.push(meta)
    }
  }
  return result
}

export function lookupNetflixTitleGenres(rawTitle: string): NetflixGenreMeta[] {
  return decodeNetflixGenreMask(lookupNetflixTitleGenreMask(rawTitle))
}

/**
 * Computes proportional local Genre DNA across all shows & films in a NetflixAnalysis.
 * Multi-genre titles distribute weight evenly across their genres so percentages sum to 100%.
 */
export function analyzeNetflixGenres(analysis: NetflixAnalysis): NetflixGenreSummary {
  const isDeep = analysis.hasExactDuration
  const catalogSize = getNetflixGenreCatalogSize()

  const acc = new Map<
    NetflixGenreId,
    {
      meta: NetflixGenreMeta
      weight: number
      hours: number
      plays: number
      titlesCount: number
      topTitles: string[]
    }
  >()

  const titleGenresByKey: Record<string, string[]> = {}
  const titleGenreMetasByKey: Record<string, NetflixGenreMeta[]> = {}
  let matchedTitlesCount = 0
  let totalWeight = 0
  let matchedWeight = 0

  for (const show of analysis.topShows) {
    const weight = isDeep ? show.hours : show.plays
    totalWeight += weight
    const genres = lookupNetflixTitleGenres(show.title)
    if (genres.length === 0) continue

    matchedTitlesCount += 1
    matchedWeight += weight
    const showKey = show.title.toLowerCase()
    titleGenresByKey[showKey] = genres.map((g) => g.label)
    titleGenreMetasByKey[showKey] = genres

    const splitWeight = weight / genres.length
    const splitHours = isDeep ? show.hours / genres.length : 0
    const splitPlays = show.plays / genres.length

    for (const meta of genres) {
      const existing = acc.get(meta.id) ?? {
        meta,
        weight: 0,
        hours: 0,
        plays: 0,
        titlesCount: 0,
        topTitles: [],
      }
      existing.weight += splitWeight
      existing.hours += splitHours
      existing.plays += splitPlays
      existing.titlesCount += 1
      if (existing.topTitles.length < 3) {
        existing.topTitles.push(show.title)
      }
      acc.set(meta.id, existing)
    }
  }

  const denom = matchedWeight > 0 ? matchedWeight : 1
  const genres: NetflixGenreStat[] = Array.from(acc.values())
    .map((entry) => ({
      id: entry.meta.id,
      label: entry.meta.label,
      color: entry.meta.color,
      sharePct: Math.round((entry.weight / denom) * 1000) / 10,
      hours: isDeep ? Math.round(entry.hours * 10) / 10 : 0,
      plays: Math.round(entry.plays * 10) / 10,
      titlesCount: entry.titlesCount,
      topTitles: entry.topTitles,
    }))
    .sort((a, b) => b.sharePct - a.sharePct || b.titlesCount - a.titlesCount)

  const matchedWeightPct = totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0

  return {
    genres,
    matchedTitlesCount,
    totalTitlesCount: analysis.topShows.length,
    matchedWeightPct,
    topGenre: genres[0] ?? null,
    titleGenresByKey,
    titleGenreMetasByKey,
    catalogSize,
  }
}
