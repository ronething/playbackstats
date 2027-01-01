"use client"

import { useId, useMemo, useRef, useState } from "react"
import { ArrowUpRight, CalendarDays, ChevronDown, Lock, Search, Sparkles, Unlock, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import { getRecapPlusCopy, type PlusPreviewRankItem, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { SpotifyRankedArtist, SpotifyRankedTrack, SpotifyStream } from "@/lib/spotify-analysis"
import {
  buildSpotifyVaultExternalUrl,
  buildVaultPreviewItems,
  buildYoutubeVaultExternalUrl,
  splitObscuredName,
} from "@/lib/vault-preview"
import type {
  YoutubeChannelCount,
  YoutubeNormalizedRecord,
  YoutubeTopVideo,
} from "@/lib/youtube-analysis"

export interface VaultEntry {
  key: string
  rank: number
  title: string
  subtitle?: string
  metricPrimary: string
  metricSecondary?: string
  firstDate?: string
  lastDate?: string
  externalUrl?: string
}

interface DeepRankingsVaultProps {
  platform: "youtube" | "spotify"
  locale?: Locale
  isPlus: boolean
  isSample?: boolean
  onRequestPlusUpgrade: (request?: PlusUpgradeRequest) => void
  youtubeData?: {
    channelCounts: YoutubeChannelCount[]
    topVideos: YoutubeTopVideo[]
    totalVideos: number
    retainedRecords?: YoutubeNormalizedRecord[]
  }
  spotifyData?: {
    topArtists: SpotifyRankedArtist[]
    topTracks: SpotifyRankedTrack[]
    activeStreams?: SpotifyStream[]
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, "0")
}

function localDateKey(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export default function DeepRankingsVault({
  platform,
  locale = "en",
  isPlus,
  isSample = false,
  onRequestPlusUpgrade,
  youtubeData,
  spotifyData,
}: DeepRankingsVaultProps) {
  const plusCopy = getRecapPlusCopy(locale)
  const copy = plusCopy.rankings
  const searchInputId = useId()
  const [tab, setTab] = useState<"primary" | "secondary">("primary")
  const [query, setQuery] = useState("")
  const [expandedAll, setExpandedAll] = useState(false)
  const loggedSearchRef = useRef(false)

  // Build full searchable primary & secondary ranked lists (covering 100% of in-memory records when present, else Top 100)
  const { primaryEntries, secondaryEntries } = useMemo<{
    primaryEntries: VaultEntry[]
    secondaryEntries: VaultEntry[]
  }>(() => {
    if (platform === "youtube" && youtubeData) {
      const safeTotal = Math.max(1, youtubeData.totalVideos)
      if (youtubeData.retainedRecords && youtubeData.retainedRecords.length > 0) {
        const chMap = new Map<
          string,
          { count: number; videos: Set<string>; firstDate: string; lastDate: string }
        >()
        const vidMap = new Map<
          string,
          { title: string; channel?: string; count: number; firstDate: string; lastDate: string }
        >()
        for (const rec of youtubeData.retainedRecords) {
          const dKey = localDateKey(rec.timestamp)
          if (rec.channel) {
            let c = chMap.get(rec.channel)
            if (!c) {
              c = { count: 0, videos: new Set<string>(), firstDate: dKey, lastDate: dKey }
              chMap.set(rec.channel, c)
            }
            c.count += 1
            c.videos.add(rec.id)
            if (dKey < c.firstDate) c.firstDate = dKey
            if (dKey > c.lastDate) c.lastDate = dKey
          }
          let v = vidMap.get(rec.id)
          if (!v) {
            v = { title: rec.title, channel: rec.channel, count: 0, firstDate: dKey, lastDate: dKey }
            vidMap.set(rec.id, v)
          }
          v.count += 1
          if (dKey < v.firstDate) v.firstDate = dKey
          if (dKey > v.lastDate) v.lastDate = dKey
        }
        const primary: VaultEntry[] = [...chMap.entries()]
          .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
          .map(([name, entry], idx) => ({
            key: `ch-${name}`,
            rank: idx + 1,
            title: name,
            subtitle: `${entry.videos.size.toLocaleString("en-US")} unique videos`,
            metricPrimary: `${entry.count.toLocaleString("en-US")}×`,
            metricSecondary: `${((entry.count / safeTotal) * 100).toFixed(1)}%`,
            firstDate: entry.firstDate,
            lastDate: entry.lastDate,
          }))
        const secondary: VaultEntry[] = [...vidMap.entries()]
          .sort((a, b) => b[1].count - a[1].count || a[1].title.localeCompare(b[1].title))
          .map(([id, entry], idx) => ({
            key: `vid-${id}`,
            rank: idx + 1,
            title: entry.title,
            subtitle: entry.channel,
            metricPrimary: `${entry.count.toLocaleString("en-US")}×`,
            firstDate: entry.firstDate,
            lastDate: entry.lastDate,
            externalUrl: buildYoutubeVaultExternalUrl(id),
          }))
        return { primaryEntries: primary, secondaryEntries: secondary }
      }

      return {
        primaryEntries: youtubeData.channelCounts.map((ch, idx) => ({
          key: `ch-${ch.name}`,
          rank: idx + 1,
          title: ch.name,
          subtitle: ch.uniqueVideos ? `${ch.uniqueVideos.toLocaleString("en-US")} unique videos` : undefined,
          metricPrimary: `${ch.count.toLocaleString("en-US")}×`,
          metricSecondary: `${((ch.count / safeTotal) * 100).toFixed(1)}%`,
          firstDate: ch.firstWatchedDate,
          lastDate: ch.lastWatchedDate,
        })),
        secondaryEntries: youtubeData.topVideos.map((vid, idx) => ({
          key: `vid-${vid.id}`,
          rank: idx + 1,
          title: vid.title,
          subtitle: vid.channel,
          metricPrimary: `${vid.count.toLocaleString("en-US")}×`,
          firstDate: vid.firstWatchedDate,
          lastDate: vid.lastWatchedDate,
          externalUrl: buildYoutubeVaultExternalUrl(vid.id),
        })),
      }
    }

    if (platform === "spotify" && spotifyData) {
      if (spotifyData.activeStreams && spotifyData.activeStreams.length > 0) {
        const totalMs = Math.max(
          1,
          spotifyData.activeStreams.reduce((sum, s) => sum + s.msPlayed, 0),
        )
        const artMap = new Map<
          string,
          { name: string; ms: number; plays: number; tracks: Set<string>; firstDate: string; lastDate: string }
        >()
        const trkMap = new Map<
          string,
          { name: string; artist: string; trackUri?: string; ms: number; plays: number; firstDate: string; lastDate: string }
        >()
        for (const s of spotifyData.activeStreams) {
          const isPlay = s.msPlayed >= 30_000
          const dKey = localDateKey(s.timestamp)
          const aKey = s.artist.toLocaleLowerCase()
          let a = artMap.get(aKey)
          if (!a) {
            a = { name: s.artist, ms: 0, plays: 0, tracks: new Set<string>(), firstDate: dKey, lastDate: dKey }
            artMap.set(aKey, a)
          }
          a.ms += s.msPlayed
          a.plays += Number(isPlay)
          if (isPlay) a.tracks.add(s.track.toLocaleLowerCase())
          if (dKey < a.firstDate) a.firstDate = dKey
          if (dKey > a.lastDate) a.lastDate = dKey

          const tKey = s.trackUri || `${aKey}::${s.track.toLocaleLowerCase()}`
          let t = trkMap.get(tKey)
          if (!t) {
            t = { name: s.track, artist: s.artist, trackUri: s.trackUri, ms: 0, plays: 0, firstDate: dKey, lastDate: dKey }
            trkMap.set(tKey, t)
          }
          if (!t.trackUri && s.trackUri) t.trackUri = s.trackUri
          t.ms += s.msPlayed
          t.plays += Number(isPlay)
          if (dKey < t.firstDate) t.firstDate = dKey
          if (dKey > t.lastDate) t.lastDate = dKey
        }

        const primary: VaultEntry[] = [...artMap.values()]
          .sort((a, b) => b.ms - a.ms)
          .map((entry, idx) => ({
            key: `art-${idx}-${entry.name}`,
            rank: idx + 1,
            title: entry.name,
            subtitle: `${entry.plays.toLocaleString("en-US")} plays · ${entry.tracks.size.toLocaleString("en-US")} tracks`,
            metricPrimary: `${(entry.ms / 3_600_000).toFixed(1)}h`,
            metricSecondary: `${((entry.ms / totalMs) * 100).toFixed(1)}%`,
            firstDate: entry.firstDate,
            lastDate: entry.lastDate,
          }))

        const secondary: VaultEntry[] = [...trkMap.values()]
          .sort((a, b) => b.plays - a.plays || b.ms - a.ms)
          .map((entry, idx) => ({
            key: `trk-${idx}-${entry.name}`,
            rank: idx + 1,
            title: entry.name,
            subtitle: entry.artist,
            metricPrimary: `${entry.plays.toLocaleString("en-US")}×`,
            metricSecondary: `${(entry.ms / 3_600_000).toFixed(1)}h`,
            firstDate: entry.firstDate,
            lastDate: entry.lastDate,
            externalUrl: buildSpotifyVaultExternalUrl(entry.trackUri, entry.name, entry.artist),
          }))
        return { primaryEntries: primary, secondaryEntries: secondary }
      }

      return {
        primaryEntries: spotifyData.topArtists.map((artist, idx) => ({
          key: `art-${artist.name}`,
          rank: idx + 1,
          title: artist.name,
          subtitle: `${artist.plays.toLocaleString("en-US")} plays · ${artist.uniqueTracks.toLocaleString("en-US")} tracks`,
          metricPrimary: `${artist.hours.toFixed(1)}h`,
          metricSecondary: `${artist.share.toFixed(1)}%`,
          firstDate: artist.firstPlayedDate,
          lastDate: artist.lastPlayedDate,
        })),
        secondaryEntries: spotifyData.topTracks.map((track, idx) => ({
          key: `trk-${track.artist}-${track.name}`,
          rank: idx + 1,
          title: track.name,
          subtitle: track.artist,
          metricPrimary: `${track.plays.toLocaleString("en-US")}×`,
          metricSecondary: `${track.hours.toFixed(1)}h`,
          firstDate: track.firstPlayedDate,
          lastDate: track.lastPlayedDate,
          externalUrl: buildSpotifyVaultExternalUrl(track.trackUri, track.name, track.artist),
        })),
      }
    }

    return { primaryEntries: [] as VaultEntry[], secondaryEntries: [] as VaultEntry[] }
  }, [platform, spotifyData, youtubeData])

  const activeList = tab === "primary" ? primaryEntries : secondaryEntries
  const beyondTop10 = useMemo(() => activeList.slice(10, 100), [activeList])
  const trimmedQuery = query.trim().toLocaleLowerCase()

  const searchMatches = useMemo(() => {
    if (!trimmedQuery) return []
    const combined = [...primaryEntries, ...secondaryEntries]
    return combined
      .filter(
        (item) =>
          item.title.toLocaleLowerCase().includes(trimmedQuery) ||
          (item.subtitle && item.subtitle.toLocaleLowerCase().includes(trimmedQuery)),
      )
      .slice(0, 50)
  }, [primaryEntries, secondaryEntries, trimmedQuery])

  if (primaryEntries.length <= 10 && secondaryEntries.length <= 10) {
    return null
  }

  const handleTriggerUnlock = (
    feature: string,
    customHighlight?: string,
    focusRank?: number | null,
    customPreviewItems?: PlusPreviewRankItem[],
  ) => {
    trackEvent("recap_plus_gate_click", {
      platform,
      feature,
      surface: "rankings_vault",
      is_sample: Boolean(isSample),
    })
    const maxRank = Math.min(100, Math.max(primaryEntries.length, secondaryEntries.length))
    const totalEntries = primaryEntries.length + secondaryEntries.length
    const highlight =
      customHighlight ||
      plusCopy.modal.highlightTemplates.rankings
        .replace("{max}", String(maxRank))
        .replace("{total}", totalEntries.toLocaleString("en-US"))

    const startIdx = focusRank ? Math.max(0, beyondTop10.findIndex((item) => item.rank === focusRank)) : 0
    const previewItems =
      customPreviewItems && customPreviewItems.length > 0
        ? customPreviewItems
        : buildVaultPreviewItems(beyondTop10, startIdx, 3)
    onRequestPlusUpgrade({ contextHighlight: highlight, previewItems })
  }

  const handlePeekLockedRow = (rank: number) => {
    trackEvent("recap_plus_vault_row_peek", {
      platform,
      rank,
    })
    handleTriggerUnlock(`rank_${rank}_row`, undefined, rank)
  }

  const handleQueryChange = (nextValue: string) => {
    setQuery(nextValue)
    if (!isPlus && nextValue.trim().length >= 2 && !loggedSearchRef.current) {
      loggedSearchRef.current = true
      const q = nextValue.trim().toLocaleLowerCase()
      const hasMatch =
        primaryEntries.some((i) => i.title.toLocaleLowerCase().includes(q)) ||
        secondaryEntries.some((i) => i.title.toLocaleLowerCase().includes(q))
      trackEvent("history_search_gate_query", {
        platform,
        has_match: hasMatch,
      })
    }
  }

  const isSpotify = platform === "spotify"
  const primaryTabLabel = isSpotify ? copy.artistsTab : copy.channelsTab
  const secondaryTabLabel = isSpotify ? copy.tracksTab : copy.videosTab

  const unlockedRows = trimmedQuery
    ? activeList
        .filter(
          (item) =>
            item.title.toLocaleLowerCase().includes(trimmedQuery) ||
            (item.subtitle && item.subtitle.toLocaleLowerCase().includes(trimmedQuery)),
        )
        .slice(0, 60)
    : expandedAll
      ? beyondTop10
      : beyondTop10.slice(0, 20)

  const lockedPreviewRows = beyondTop10.slice(0, 5)

  return (
    <div
      id="deep-rankings-vault"
      translate="no"
      className="notranslate mt-8 overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-500/[0.06] via-[#111114] to-[#0b0b0e] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-mono text-[11px] font-semibold uppercase tracking-[0.16em] ${
                isSpotify ? "text-[#4ade80]" : "text-amber-300"
              }`}
            >
              {copy.eyebrow}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                isPlus
                  ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                  : "border-amber-300/30 bg-amber-400/10 text-amber-200"
              }`}
            >
              {isPlus ? <Unlock className="h-2.5 w-2.5" aria-hidden="true" /> : <Lock className="h-2.5 w-2.5" aria-hidden="true" />}
              <span>Plus</span>
            </span>
          </div>
          <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-white sm:text-xl">
            {isSpotify ? copy.titleSpotify : copy.titleYoutube}
          </h3>
          <p className="mt-1 text-xs leading-5 text-zinc-400">{copy.subtitle}</p>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1 self-start rounded-xl border border-white/10 bg-black/35 p-1">
          <button
            type="button"
            aria-pressed={tab === "primary"}
            onClick={() => setTab("primary")}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              tab === "primary" ? "bg-white/15 text-white" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {primaryTabLabel}
          </button>
          <button
            type="button"
            aria-pressed={tab === "secondary"}
            onClick={() => setTab("secondary")}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              tab === "secondary" ? "bg-white/15 text-white" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {secondaryTabLabel}
          </button>
        </div>
      </div>

      {/* Instant History Search Input */}
      <div className="relative mt-4">
        <label htmlFor={searchInputId} className="sr-only">
          {isSpotify ? copy.searchPlaceholderSpotify : copy.searchPlaceholderYoutube}
        </label>
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
          aria-hidden="true"
        />
        <input
          id={searchInputId}
          type="search"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder={isSpotify ? copy.searchPlaceholderSpotify : copy.searchPlaceholderYoutube}
          className="h-11 w-full rounded-xl border border-white/15 bg-black/45 pl-10 pr-9 text-sm text-white placeholder:text-zinc-500 focus:border-amber-300/60 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Free User Locked Search Match Feedback */}
      {!isPlus && trimmedQuery.length >= 2 && (
        <div className="mt-3 space-y-2.5 rounded-xl border border-amber-300/35 bg-amber-400/10 p-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-xs leading-5 text-amber-100">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <span>
                {searchMatches.length > 0
                  ? copy.lockedMatchBanner.replace("{count}", searchMatches.length.toLocaleString("en-US"))
                  : copy.lockedNoMatchBanner}
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                handleTriggerUnlock(
                  "history_search_reveal",
                  searchMatches.length > 0
                    ? copy.lockedMatchBanner.replace("{count}", searchMatches.length.toLocaleString("en-US"))
                    : undefined,
                  null,
                  searchMatches.length > 0 ? buildVaultPreviewItems(searchMatches, 0, 3) : undefined,
                )
              }
              className="h-9 shrink-0 bg-amber-300 text-xs font-semibold text-zinc-950 hover:bg-amber-200"
            >
              <Lock className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.unlockVaultCta}</span>
            </Button>
          </div>

          {searchMatches.length > 0 && (
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-amber-300/20 bg-black/40">
              {searchMatches.slice(0, 3).map((row) => {
                const obscured = splitObscuredName(row.title)
                const matchBannerText = copy.lockedMatchBanner.replace(
                  "{count}",
                  searchMatches.length.toLocaleString("en-US"),
                )
                return (
                  <button
                    key={`match-${row.key}`}
                    type="button"
                    onClick={() =>
                      handleTriggerUnlock(
                        "history_search_row_click",
                        matchBannerText,
                        null,
                        buildVaultPreviewItems(searchMatches, 0, 3),
                      )
                    }
                    className="group flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-amber-400/[0.08]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-8 shrink-0 font-mono text-xs font-semibold tabular-nums text-amber-300">
                        #{pad2(row.rank)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-100">
                          <span>{obscured.prefix}</span>
                          <span aria-hidden="true" inert className="select-none text-zinc-400 blur-[5px]">
                            {obscured.rest}
                          </span>
                        </p>
                        {row.firstDate && (
                          <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                            <CalendarDays className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {copy.firstWatchedPrefix} {row.firstDate.slice(0, 4)}-••-••
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        inert
                        className="select-none font-mono text-sm font-semibold tabular-nums text-zinc-300 blur-[4px]"
                      >
                        {row.metricPrimary}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200 group-hover:bg-amber-400/20">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>Plus</span>
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Locked Ranks #11–#15 Preview for Free Users */}
      {!isPlus && (
        <div className="mt-4 space-y-3">
          {!(trimmedQuery.length >= 2 && searchMatches.length > 0) && (
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-black/30">
              {lockedPreviewRows.map((row) => {
                const obscured = splitObscuredName(row.title)
                return (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => handlePeekLockedRow(row.rank)}
                    className="group flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-amber-400/[0.06]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-7 shrink-0 font-mono text-xs font-semibold tabular-nums text-amber-300/90">
                        #{pad2(row.rank)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-100">
                          <span>{obscured.prefix}</span>
                          <span aria-hidden="true" inert className="select-none text-zinc-400 blur-[5px]">
                            {obscured.rest}
                          </span>
                        </p>
                        {row.firstDate && (
                          <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                            <CalendarDays className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {copy.firstWatchedPrefix} {row.firstDate.slice(0, 4)}-••-••
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        inert
                        className="select-none font-mono text-sm font-semibold tabular-nums text-zinc-300 blur-[4px]"
                      >
                        {row.metricPrimary}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200 group-hover:bg-amber-400/20">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>Plus</span>
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          <div className="space-y-1.5">
            <Button
              type="button"
              onClick={() => handleTriggerUnlock("top_100_cta")}
              className="h-11 w-full bg-amber-300 text-sm font-semibold text-zinc-950 hover:bg-amber-200"
            >
              <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>{copy.unlockVaultCta}</span>
            </Button>
            <p className="text-center font-mono text-[11px] text-zinc-400">{plusCopy.modal.oneTimePill}</p>
          </div>
        </div>
      )}

      {/* Full Unlocked Search & Top 100 List for Plus Users */}
      {isPlus && (
        <div className="mt-4 space-y-3">
          {unlockedRows.length === 0 ? (
            <p className="rounded-xl border border-white/[0.08] bg-black/25 px-4 py-6 text-center text-xs text-zinc-400">
              No matching records in this period.
            </p>
          ) : (
            <div className="max-h-[420px] divide-y divide-white/[0.06] overflow-y-auto rounded-xl border border-white/[0.08] bg-black/30">
              {unlockedRows.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-white/[0.03]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-8 shrink-0 font-mono text-xs font-semibold tabular-nums text-zinc-400">
                      #{pad2(row.rank)}
                    </span>
                    <div className="min-w-0">
                      {row.externalUrl ? (
                        <a
                          href={row.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={row.title}
                          className="group/link inline-flex max-w-full items-center gap-1 text-sm font-medium text-white transition-colors hover:text-amber-200"
                        >
                          <span className="truncate">{row.title}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition-colors group-hover/link:text-amber-300"
                            aria-hidden="true"
                          />
                        </a>
                      ) : (
                        <p className="truncate text-sm font-medium text-white" title={row.title}>
                          {row.title}
                        </p>
                      )}
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400">
                        {row.subtitle && <span className="truncate">{row.subtitle}</span>}
                        {row.firstDate && (
                          <span className="font-mono text-zinc-500">
                            {copy.firstWatchedPrefix} {row.firstDate}
                            {row.lastDate && row.lastDate !== row.firstDate
                              ? ` · ${copy.lastWatchedPrefix} ${row.lastDate}`
                              : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <span className="text-sm font-semibold text-white">{row.metricPrimary}</span>
                    {row.metricSecondary && (
                      <span className="ml-2 text-xs text-zinc-500">{row.metricSecondary}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {!trimmedQuery && !expandedAll && beyondTop10.length > 20 && (
            <button
              type="button"
              onClick={() => setExpandedAll(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.showMoreLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
