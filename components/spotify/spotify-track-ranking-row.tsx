"use client"

import { ArrowUpRight, ExternalLink, Play, X } from "lucide-react"

import SpotifyArtwork from "@/components/spotify/spotify-artwork"
import type { SpotifyRankedTrack } from "@/lib/spotify-analysis"
import { buildSpotifySearchUrl, buildSpotifyTrackLinks } from "@/lib/spotify-links"

interface SpotifyTrackRankingRowProps {
  activeTrackId: string | null
  maxPlays: number
  onActiveTrackChange: (trackId: string | null) => void
  rank: number
  track: SpotifyRankedTrack
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  return `${hours.toLocaleString("en-US", { maximumFractionDigits: 1 })} hr`
}

export default function SpotifyTrackRankingRow({
  activeTrackId,
  maxPlays,
  onActiveTrackChange,
  rank,
  track,
}: SpotifyTrackRankingRowProps) {
  const links = buildSpotifyTrackLinks(track.trackUri)
  const externalUrl = links?.spotifyUrl ?? buildSpotifySearchUrl(track.name, track.artist)
  const isActive = Boolean(links && activeTrackId === links.trackId)
  const percentage = Math.max(4, (track.plays / Math.max(1, maxPlays)) * 100)
  const subtitle = `${track.artist}${track.album ? ` · ${track.album}` : ""} · ${formatHours(track.hours)}`

  return (
    <div translate="no" className="notranslate">
      <div className="group relative flex items-center gap-3 overflow-hidden px-2.5 py-2.5 transition-colors hover:bg-white/[0.03]">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 bg-[#1DB954]/[0.06] transition-all group-hover:bg-[#1DB954]/[0.11]"
          style={{ width: `${percentage}%` }}
        />

        <span className="relative w-5 shrink-0 font-mono text-xs tabular-nums text-zinc-500">
          {String(rank).padStart(2, "0")}
        </span>

        {links ? (
          <button
            type="button"
            onClick={() => onActiveTrackChange(isActive ? null : links.trackId)}
            aria-expanded={isActive}
            aria-label={isActive ? `Close preview for ${track.name}` : `Preview ${track.name} in Spotify player`}
            className="group/art relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB954]"
          >
            <SpotifyArtwork
              trackUri={track.trackUri}
              alt={`${track.album || track.name} cover`}
              className="h-full w-full"
              iconClassName="h-4 w-4"
            />
            <span
              className={`absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity ${
                isActive ? "opacity-100" : "opacity-0 group-hover/art:opacity-100 group-focus-visible/art:opacity-100"
              }`}
              aria-hidden="true"
            >
              {isActive ? (
                <span key="row-close-icon" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950/90 text-white">
                  <X className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span key="row-play-icon" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1DB954] text-zinc-950">
                  <Play className="ml-0.5 h-3 w-3 fill-current" />
                </span>
              )}
            </span>
          </button>
        ) : (
          <SpotifyArtwork
            trackUri={track.trackUri}
            alt={`${track.album || track.name} cover`}
            className="relative h-11 w-11 rounded-lg border border-white/[0.1]"
            iconClassName="h-4 w-4"
          />
        )}

        {externalUrl ? (
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="relative flex min-w-0 flex-1 items-center gap-3"
          >
            <div className="min-w-0 flex-1">
              <p
                className="flex items-center gap-1 truncate text-sm font-medium text-zinc-100 transition-colors group-hover:text-[#4ade80]"
                title={track.name}
              >
                <span className="truncate">{track.name}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              </p>
              <p className="mt-0.5 truncate text-xs text-zinc-500" title={subtitle}>
                {subtitle}
              </p>
            </div>
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-zinc-200">
              {`${track.plays.toLocaleString("en-US")}×`}
            </span>
          </a>
        ) : (
          <div className="relative flex min-w-0 flex-1 items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-100" title={track.name}>
                {track.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-zinc-500" title={subtitle}>
                {subtitle}
              </p>
            </div>
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-zinc-200">
              {`${track.plays.toLocaleString("en-US")}×`}
            </span>
          </div>
        )}
      </div>

      {isActive && links ? (
        <div key="spotify-embed" className="relative border-t border-white/[0.07] bg-black/30 px-3 py-2.5">
          <iframe
            src={`${links.embedUrl}&theme=0`}
            title={`Spotify player for ${track.name} by ${track.artist}`}
            width="100%"
            height="80"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            className="rounded-xl border-0"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
            <span>Player supplied by Spotify. Playback availability depends on Spotify and your region.</span>
            <a
              href={links.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center text-zinc-400 underline-offset-4 hover:text-white hover:underline"
            >
              Open in Spotify
              <ExternalLink className="ml-1 h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : null}
    </div>
  )
}
