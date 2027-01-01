"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, Copy, ExternalLink, Grid2x2, Orbit, Sparkles } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import {
  ORBIT_THEMES,
  buildOrbitSharePostText,
  computeOrbitLayout,
  formatPercentileRankTag,
  getOrbitAvatarTint,
  getOrbitInitials,
  getProxiedAvatarUrl,
  getViralPlatformMeta,
} from "@/lib/orbit-layout"
import { buildChannelIntentUrl, legacyCopyText } from "@/lib/social-share"
import type { OrbitItem, OrbitSnapshotPayload } from "@/lib/viral-schema"

interface SharedOrbitViewProps {
  slug: string
  payload: OrbitSnapshotPayload
  viewCount: number
}

const VIEWBOX = 640

function appendCircleAttribution(path: string): string {
  const sep = path.includes("?") ? "&" : "?"
  return `${path}${sep}utm_source=circle_share&utm_medium=social`
}

export default function SharedOrbitView({
  slug,
  payload,
  viewCount,
}: SharedOrbitViewProps) {
  const theme = ORBIT_THEMES[payload.theme]
  const isLightTheme = theme.tone === "light"
  const platformMeta = getViralPlatformMeta(payload.platform)
  const [viewMode, setViewMode] = useState<"orbit" | "top12">(
    payload.layout === "top12" ? "top12" : "orbit",
  )
  const [selectedRank, setSelectedRank] = useState<number>(1)
  const [copied, setCopied] = useState(false)
  const trackedInspectRef = useRef(false)

  useEffect(() => {
    trackEvent("shared_circle_view", {
      platform: payload.platform,
      layout: payload.layout ?? "orbit",
      ring_size: payload.ringSize,
      has_percentile: Boolean(payload.percentile),
      is_sample: Boolean(payload.isSample),
    })
  }, [payload.platform, payload.layout, payload.ringSize, payload.percentile, payload.isSample])

  const layout = useMemo(
    () =>
      computeOrbitLayout({
        items: payload.items,
        ringSize: payload.ringSize,
        centerX: VIEWBOX / 2,
        centerY: VIEWBOX / 2,
        maxRadius: 258,
      }),
    [payload.items, payload.ringSize],
  )

  const selectedItem: OrbitItem =
    payload.items.find((item) => item.rank === selectedRank) ?? payload.items[0]

  const createHref = appendCircleAttribution(platformMeta.createPath)
  const sampleHref = appendCircleAttribution(platformMeta.samplePath)
  const platformTitle = `${platformMeta.label} ${platformMeta.circleNoun}`

  const handleSelectRank = (rank: number, fromClick = false) => {
    setSelectedRank(rank)
    if (fromClick && !trackedInspectRef.current) {
      trackedInspectRef.current = true
      trackEvent("shared_circle_inspect", {
        platform: payload.platform,
        rank_bucket: rank === 1 ? "1" : rank <= 8 ? "2-8" : "9+",
      })
    }
  }

  const copyShareUrl = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : `https://playbackstats.com/s/${slug}`
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        ok = true
      } else {
        ok = legacyCopyText(shareUrl)
      }
    } catch {
      ok = legacyCopyText(shareUrl)
    }
    if (ok) {
      trackEvent("shared_circle_cta_click", { platform: payload.platform, cta: "copy_link" })
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const shareOnX = () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : `https://playbackstats.com/s/${slug}`
    trackEvent("shared_circle_cta_click", { platform: payload.platform, cta: "share_x" })
    const intent = buildChannelIntentUrl("twitter", {
      url: shareUrl,
      text: buildOrbitSharePostText({
        platform: payload.platform,
        layout: viewMode,
        periodLabel: payload.periodLabel,
        items: payload.items,
        percentile: payload.percentile,
      }),
    })
    window.open(intent, "_blank", "noopener,noreferrer,width=640,height=600")
  }

  const badges =
    payload.percentiles && payload.percentiles.length > 0
      ? payload.percentiles
      : payload.percentile
        ? [payload.percentile]
        : []

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: theme.accent }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {platformTitle} · {payload.periodLabel}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-[-0.035em] text-white sm:text-4xl">
            {payload.displayName === "YOU"
              ? `${payload.periodLabel} ${platformTitle}`
              : `${payload.displayName}’s ${platformTitle}`}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            {payload.archetypeTitle} · {payload.heroMetric} {payload.heroLabel}
            {viewCount > 1 ? ` · ${viewCount.toLocaleString("en-US")} views` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/12 bg-white/[0.04] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("orbit")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "orbit" ? "bg-white text-zinc-950" : "text-zinc-300 hover:text-white"
              }`}
            >
              <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Orbit</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("top12")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "top12" ? "bg-white text-zinc-950" : "text-zinc-300 hover:text-white"
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Top 12</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void copyShareUrl()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-xs font-semibold text-white hover:bg-white/12"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy link</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={shareOnX}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-xs font-semibold text-white hover:bg-white/12"
          >
            <span>Share on X</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <Link
            href={createHref}
            onClick={() =>
              trackEvent("shared_circle_cta_click", {
                platform: payload.platform,
                cta: "make_yours_top",
              })
            }
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
          >
            <span>Make yours free</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Main Split: Interactive Orbit/Top 12 Stage + Inspector & CTA */}
      <div className="grid gap-8 lg:grid-cols-[minmax(320px,620px)_1fr] lg:items-start">
        {viewMode === "top12" ? (
          <div
            className="rounded-3xl border border-white/12 p-5 shadow-2xl sm:p-6"
            style={{
              background: `linear-gradient(180deg, ${theme.bgStart} 0%, ${theme.bgMid} 45%, ${theme.bgEnd} 100%)`,
            }}
          >
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {payload.items.slice(0, 12).map((item) => {
                const isSelected = item.rank === selectedItem.rank
                const isTop1 = item.rank === 1
                const proxied = getProxiedAvatarUrl(item.avatarUrl)
                return (
                  <button
                    key={item.rank}
                    type="button"
                    onClick={() => handleSelectRank(item.rank, true)}
                    className={`flex flex-col items-center rounded-2xl border p-3 text-center transition-all ${
                      isLightTheme
                        ? isSelected
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : isTop1
                            ? "border-[#c84327] bg-[#16161a] text-white"
                            : "border-zinc-900/15 bg-[#faf7f1] text-zinc-900 hover:bg-white"
                        : isSelected
                          ? "border-white bg-white/12"
                          : isTop1
                            ? "border-amber-300/45 bg-amber-400/10 hover:bg-amber-400/15"
                            : "border-white/10 bg-white/[0.04] hover:bg-white/[0.09]"
                    }`}
                  >
                    <span
                      className="self-start font-mono text-[10px] font-bold"
                      style={{ color: isTop1 ? theme.crownColor : isLightTheme && !isSelected ? "#71717a" : "#a1a1aa" }}
                    >
                      #{item.rank}
                    </span>
                    <span
                      className="mt-1 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2 sm:h-16 sm:w-16"
                      style={{
                        borderColor: isTop1 ? theme.crownColor : isLightTheme ? "rgba(24,24,27,0.22)" : "rgba(255,255,255,0.3)",
                        backgroundColor: getOrbitAvatarTint(item.rank - 1),
                      }}
                    >
                      {proxied ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={proxied}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-extrabold text-white">
                          {getOrbitInitials(item.name)}
                        </span>
                      )}
                    </span>
                    <span
                      className={`mt-2 w-full truncate text-xs font-semibold ${
                        isLightTheme && !isTop1 && !isSelected ? "text-zinc-900" : "text-white"
                      }`}
                    >
                      {item.name}
                    </span>
                    <span
                      className={`mt-0.5 font-mono text-[10px] ${
                        isLightTheme && !isTop1 && !isSelected ? "text-zinc-600" : "text-zinc-400"
                      }`}
                    >
                      {item.metricLabel}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div
            className="relative aspect-square w-full overflow-hidden rounded-3xl border border-white/12 shadow-2xl"
            style={{
              background: `radial-gradient(circle at 50% 48%, ${theme.bgStart} 0%, ${theme.bgMid} 58%, ${theme.bgEnd} 100%)`,
            }}
          >
            <svg
              viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="shared-orbit-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={theme.accent} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={theme.accent} stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx={VIEWBOX / 2} cy={VIEWBOX / 2} r={275} fill="url(#shared-orbit-glow)" />
              {layout.rings.map((ring) => (
                <circle
                  key={ring.ringIndex}
                  cx={layout.centerX}
                  cy={layout.centerY}
                  r={ring.radius}
                  fill="none"
                  stroke={theme.ringStroke}
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                />
              ))}
            </svg>

            <div
              className="pointer-events-none absolute flex flex-col items-center justify-center rounded-full border-2 bg-[#0a0a0f]/95 text-center shadow-lg"
              style={{
                left: `${(layout.centerX / VIEWBOX) * 100}%`,
                top: `${(layout.centerY / VIEWBOX) * 100}%`,
                width: `${((layout.centerRadius * 2) / VIEWBOX) * 100}%`,
                height: `${((layout.centerRadius * 2) / VIEWBOX) * 100}%`,
                transform: "translate(-50%, -50%)",
                borderColor: theme.accent,
              }}
            >
              {payload.centerEmoji && (
                <span className="text-base leading-none sm:text-xl" aria-hidden="true">
                  {payload.centerEmoji}
                </span>
              )}
              <span className="max-w-[85%] truncate text-xs font-bold text-white sm:text-base">
                {payload.displayName}
              </span>
              <span
                className="mt-0.5 font-mono text-[10px] font-bold sm:text-xs"
                style={{ color: theme.accent }}
              >
                {payload.heroMetric}
              </span>
            </div>

            {layout.nodes.map((node) => {
              const isSelected = node.item.rank === selectedItem.rank
              const isTop1 = node.item.rank === 1
              const proxied = getProxiedAvatarUrl(node.item.avatarUrl)
              const diameterPct = ((node.radius * 2) / VIEWBOX) * 100

              return (
                <button
                  key={node.item.rank}
                  type="button"
                  onClick={() => handleSelectRank(node.item.rank, true)}
                  onMouseEnter={() => handleSelectRank(node.item.rank, false)}
                  aria-label={`Rank #${node.item.rank} ${node.item.name} (${node.item.metricLabel})`}
                  className="group absolute rounded-full transition-transform duration-150 hover:z-30 hover:scale-110 focus-visible:z-30 focus-visible:scale-110 focus-visible:outline-none"
                  style={{
                    left: `${(node.x / VIEWBOX) * 100}%`,
                    top: `${(node.y / VIEWBOX) * 100}%`,
                    width: `${diameterPct}%`,
                    height: `${diameterPct}%`,
                    transform: "translate(-50%, -50%)",
                    zIndex: isSelected ? 25 : isTop1 ? 20 : 10 - node.ringIndex,
                  }}
                >
                  <span
                    className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 shadow-md"
                    style={{
                      borderColor: isSelected
                        ? "#ffffff"
                        : isTop1
                          ? theme.crownColor
                          : node.ringIndex === 0
                            ? "rgba(255,255,255,0.65)"
                            : "rgba(255,255,255,0.28)",
                      backgroundColor: getOrbitAvatarTint(node.item.rank - 1),
                    }}
                  >
                    {proxied ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={proxied}
                        alt={node.item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] font-extrabold text-white sm:text-xs">
                        {getOrbitInitials(node.item.name)}
                      </span>
                    )}
                  </span>

                  {isTop1 && (
                    <span
                      className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-black text-zinc-950 shadow"
                      style={{ backgroundColor: theme.crownColor }}
                    >
                      #1
                    </span>
                  )}
                </button>
              )
            })}

            <div
              className={`pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] ${
                isLightTheme ? "text-zinc-600" : "text-white/55"
              }`}
            >
              Tap or hover any circle to inspect
            </div>
            <div
              className={`pointer-events-none absolute bottom-3 right-4 font-mono text-[10px] font-semibold ${
                isLightTheme ? "text-zinc-800" : "text-white/70"
              }`}
            >
              playbackstats.com
            </div>
          </div>
        )}

        {/* Right Side: Selected Creator Inspector + Global Ranks + Top 8 + Viral CTA */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-5">
            <div className="flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2"
                style={{
                  borderColor: selectedItem.rank === 1 ? theme.crownColor : theme.accent,
                  backgroundColor: getOrbitAvatarTint(selectedItem.rank - 1),
                }}
              >
                {selectedItem.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getProxiedAvatarUrl(selectedItem.avatarUrl) ?? selectedItem.avatarUrl}
                    alt={selectedItem.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-base font-extrabold text-white">
                    {getOrbitInitials(selectedItem.name)}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[11px] font-bold text-zinc-950"
                    style={{ backgroundColor: selectedItem.rank === 1 ? theme.crownColor : theme.accent }}
                  >
                    #{selectedItem.rank}
                  </span>
                  {selectedItem.handle && (
                    <span className="truncate font-mono text-xs text-zinc-400">
                      {selectedItem.handle}
                    </span>
                  )}
                </div>
                <h2 className="mt-1 truncate text-lg font-bold text-white">
                  {selectedItem.name}
                </h2>
                <p className="text-xs text-zinc-400">{selectedItem.metricLabel}</p>
              </div>

              {selectedItem.externalUrl && (
                <a
                  href={selectedItem.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-zinc-200 hover:bg-white/15"
                  aria-label={`Open ${selectedItem.name}`}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {badges.length > 0 && (
            <div className="space-y-2.5">
              <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
                Global Percentile Ranks
              </span>
              <div className="grid gap-2.5">
                {badges.map((badge) => (
                  <div
                    key={badge.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-black/40 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{badge.headline}</p>
                      <p className="font-mono text-[11px] text-zinc-500">{badge.valueLabel}</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
                      {formatPercentileRankTag(badge.percentile)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {payload.roastLine && (
            <div className="rounded-2xl border border-rose-400/25 bg-rose-500/[0.07] p-4">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-rose-300">
                AI Roast Verdict
              </span>
              <p className="mt-1.5 text-sm italic leading-6 text-zinc-100">
                “{payload.roastLine}”
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
            <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
              Inner Ring Top 8
            </span>
            <ol className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {payload.items.slice(0, 8).map((item) => (
                <li key={item.rank}>
                  <button
                    type="button"
                    onClick={() => handleSelectRank(item.rank, true)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                      item.rank === selectedItem.rank
                        ? "bg-white/12 text-white"
                        : "text-zinc-300 hover:bg-white/[0.06]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="w-5 font-mono text-[11px] text-zinc-500">#{item.rank}</span>
                      <span className="truncate font-medium">{item.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                      {item.metricLabel}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-white/15 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-5">
            <h2 className="text-base font-bold text-white">
              Who actually owns your {platformMeta.label} time?
            </h2>
            <p className="mt-1 text-xs leading-5 text-zinc-400">
              Generate your own {platformTitle} or Top 12 Poster in seconds. Your raw history file is parsed 100% locally in your browser — never uploaded.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                href={createHref}
                onClick={() =>
                  trackEvent("shared_circle_cta_click", {
                    platform: payload.platform,
                    cta: "make_yours_bottom",
                  })
                }
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                <span>Build my {platformMeta.label} Circle</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href={sampleHref}
                onClick={() =>
                  trackEvent("shared_circle_cta_click", {
                    platform: payload.platform,
                    cta: "try_demo",
                  })
                }
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-white hover:bg-white/12"
              >
                <span>Try interactive demo</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
