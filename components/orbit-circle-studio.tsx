"use client"

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react"
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Globe,
  Grid2x2,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  Orbit,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import {
  ORBIT_THEMES,
  buildOrbitSharePostText,
  formatPercentileRankTag,
  getSelectableOrbitThemes,
  getViralPlatformMeta,
  isFreeOrbitConfig,
} from "@/lib/orbit-layout"
import {
  renderOrbitCardCanvas,
  type GeneratedOrbitCanvas,
} from "@/lib/orbit-card-canvas"
import type { Locale } from "@/lib/i18n"
import { RECAP_PLUS_PRICE_LABEL } from "@/lib/recap-plus-config"
import type { PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import {
  buildChannelIntentUrl,
  legacyCopyText,
} from "@/lib/social-share"
import {
  canCopyShareCardImage,
  canNativeShareCardImage,
  copyShareCardBlob,
  downloadShareCardBlob,
  loadUserPhotoFile,
  shareShareCardBlob,
} from "@/lib/share-card-canvas"
import {
  deleteOrbitShareLink,
  fetchGlobalBenchmarks,
  publishOrbitShareLink,
  resolveOrbitAvatars,
  type PublishedShareLink,
  type ResolvedAvatarMeta,
} from "@/lib/viral-client"
import {
  ORBIT_RING_SIZES,
  type BenchmarkRequest,
  type GlobalPercentileBadge,
  type OrbitItem,
  type OrbitLayoutMode,
  type OrbitRingSize,
  type OrbitThemeId,
  type ViralPlatform,
} from "@/lib/viral-schema"

export interface OrbitCandidateEntity {
  key: string
  name: string
  metricLabel: string
  channelId?: string
  trackUri?: string
  avatarUrl?: string
  externalUrl?: string
}

interface OrbitCircleStudioProps {
  id?: string
  platform: ViralPlatform
  periodLabel: string
  heroMetric: string
  heroLabel: string
  archetypeTitle: string
  roastLine?: string
  candidates: readonly OrbitCandidateEntity[]
  benchmarkMetrics: BenchmarkRequest["metrics"]
  locale?: Locale
  isPlus?: boolean
  isSample?: boolean
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
}

const CENTER_EMOJI_CHOICES = ["", "🎧", "🎬", "🦉", "🔥", "✨"] as const

export default function OrbitCircleStudio({
  id,
  platform,
  periodLabel,
  heroMetric,
  heroLabel,
  archetypeTitle,
  roastLine,
  candidates,
  benchmarkMetrics,
  locale = "en",
  isPlus = false,
  isSample = false,
  onRequestPlusUpgrade,
}: OrbitCircleStudioProps) {
  const headingId = useId()
  const displayNameInputId = useId()
  const avatarUploadId = useId()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const trackedViewRef = useRef(false)

  const platformMeta = getViralPlatformMeta(platform)
  const selectableThemes = useMemo(() => getSelectableOrbitThemes(platform), [platform])
  const [layout, setLayout] = useState<OrbitLayoutMode>("orbit")
  const [ringSize, setRingSize] = useState<OrbitRingSize>(() =>
    candidates.length >= 16 ? 24 : 8,
  )
  const [theme, setTheme] = useState<OrbitThemeId>(platformMeta.defaultTheme)
  const [displayName, setDisplayName] = useState("YOU")
  const [centerEmoji, setCenterEmoji] = useState<string>("")
  const [centerPhoto, setCenterPhoto] = useState<HTMLImageElement | null>(null)
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(() => new Set())
  const [showPrivacyFilter, setShowPrivacyFilter] = useState(false)
  const [hideWatermarkOverride, setHideWatermarkOverride] = useState<boolean | null>(null)
  const [submitAnonymous, setSubmitAnonymous] = useState(!isSample)

  const [avatarMap, setAvatarMap] = useState<Record<string, ResolvedAvatarMeta>>({})
  const [loadedAvatarSig, setLoadedAvatarSig] = useState<string | null>(null)
  const [benchmarks, setBenchmarks] = useState<GlobalPercentileBadge[]>([])
  const [highlightBadge, setHighlightBadge] = useState<GlobalPercentileBadge | null>(null)
  const [loadedBenchmarkSig, setLoadedBenchmarkSig] = useState<string | null>(null)

  const [preview, setPreview] = useState<GeneratedOrbitCanvas | null>(null)
  const [renderError, setRenderError] = useState(false)
  const [imageActionState, setImageActionState] = useState<
    "idle" | "downloading" | "copied" | "shared" | "copy_error"
  >("idle")
  const [publishing, setPublishing] = useState(false)
  const [publishError, setPublishError] = useState<string | null>(null)
  const [published, setPublished] = useState<PublishedShareLink | null>(null)
  const [copiedTarget, setCopiedTarget] = useState<"url" | "caption" | null>(null)
  const [deleting, setDeleting] = useState(false)

  const prevUrlRef = useRef<string | null>(null)
  const canCopyImage = useSyncExternalStore(() => () => {}, canCopyShareCardImage, () => false)
  const canNativeShare = useSyncExternalStore(() => () => {}, canNativeShareCardImage, () => false)

  const isStory916Locked = !isPlus && layout === "story916"
  const isTop50Locked = !isPlus && layout === "orbit" && ringSize === 50
  const isThemeLocked = !isPlus && theme !== platformMeta.defaultTheme
  // Pro collector themes & 9:16 Story preview and export watermark-free by default unless manually toggled
  const isCollectorPlusConfig = layout === "story916" || theme !== platformMeta.defaultTheme
  const hideWatermark =
    hideWatermarkOverride !== null ? hideWatermarkOverride : isCollectorPlusConfig
  const isWatermarkLocked = !isPlus && hideWatermark
  const requiresPlus =
    !isPlus &&
    !isFreeOrbitConfig({
      platform,
      layout,
      ringSize,
      theme,
      hideWatermark,
    })
  const gateReason: "story916" | "top50" | "theme" | "watermark" = isStory916Locked
    ? "story916"
    : isTop50Locked
      ? "top50"
      : isThemeLocked
        ? "theme"
        : "watermark"
  const previewWatermarkLabel = !requiresPlus
    ? false
    : isStory916Locked
      ? "RECAP PLUS · 9:16 STORY PREVIEW"
      : isTop50Locked
        ? "RECAP PLUS · TOP 50 PREVIEW"
        : isThemeLocked
          ? `RECAP PLUS · ${ORBIT_THEMES[theme].label.toUpperCase()} THEME`
          : "RECAP PLUS · NO-WATERMARK PREVIEW"

  // Viewport exposure tracking (fires once when Circle Studio enters screen)
  useEffect(() => {
    const node = containerRef.current
    if (!node || trackedViewRef.current || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !trackedViewRef.current) {
          trackedViewRef.current = true
          trackEvent("circle_studio_view", {
            platform,
            locale,
            is_sample: isSample,
            candidate_count: Math.min(50, candidates.length),
          })
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [platform, locale, isSample, candidates.length])

  // Resolve real circular avatars via cached backend lookup
  const avatarLookupSignature = useMemo(
    () =>
      candidates
        .slice(0, 50)
        .map((c) => `${c.key}:${c.channelId ?? c.trackUri ?? ""}`)
        .join("|"),
    [candidates],
  )
  const avatarsLoading = avatarLookupSignature.length > 0 && loadedAvatarSig !== avatarLookupSignature

  useEffect(() => {
    const slice = candidates.slice(0, 50)
    if (slice.length === 0) return
    const controller = new AbortController()

    resolveOrbitAvatars({
      platform,
      items: slice.map((c) => ({
        key: c.key,
        name: c.name,
        channelId: c.channelId,
        trackUri: c.trackUri,
      })),
      signal: controller.signal,
    })
      .then((resolved) => {
        if (!controller.signal.aborted && Object.keys(resolved).length > 0) {
          setAvatarMap((prev) => ({ ...prev, ...resolved }))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedAvatarSig(avatarLookupSignature)
      })

    return () => controller.abort()
  }, [platform, avatarLookupSignature, candidates])

  // Fetch anonymous global percentiles
  const benchmarkSignature = useMemo(
    () =>
      JSON.stringify({
        platform,
        submitAnonymous: submitAnonymous && !isSample,
        ...benchmarkMetrics,
      }),
    [platform, submitAnonymous, isSample, benchmarkMetrics],
  )
  const benchmarksLoading = loadedBenchmarkSig !== benchmarkSignature

  useEffect(() => {
    const controller = new AbortController()
    fetchGlobalBenchmarks(
      {
        platform,
        submitAnonymous: submitAnonymous && !isSample,
        metrics: benchmarkMetrics,
      },
      controller.signal,
    )
      .then((res) => {
        if (!controller.signal.aborted) {
          setBenchmarks(res.badges)
          setHighlightBadge(res.highlight)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedBenchmarkSig(benchmarkSignature)
      })

    return () => controller.abort()
  }, [benchmarkSignature, platform, submitAnonymous, isSample, benchmarkMetrics])

  const effectiveLimit = layout === "top12" ? 12 : layout === "story916" ? Math.min(ringSize, 24) : ringSize

  const orbitItems = useMemo<OrbitItem[]>(() => {
    const filtered = candidates.filter((c) => !hiddenKeys.has(c.key)).slice(0, effectiveLimit)
    return filtered.map((c, idx) => {
      const meta = avatarMap[c.key]
      const avatarUrl = meta?.avatarUrl ?? c.avatarUrl
      const externalUrl =
        c.externalUrl ??
        ((platform === "youtube" || platform === "youtube-music") && c.channelId
          ? `https://www.youtube.com/channel/${c.channelId}`
          : undefined)
      return {
        rank: idx + 1,
        name: c.name,
        metricLabel: c.metricLabel,
        ...(meta?.handle ? { handle: meta.handle } : {}),
        ...(c.channelId ? { channelId: c.channelId } : {}),
        ...(avatarUrl ? { avatarUrl } : {}),
        ...(externalUrl ? { externalUrl } : {}),
      }
    })
  }, [candidates, hiddenKeys, effectiveLimit, avatarMap, platform])

  const resolvedAvatarCount = useMemo(
    () => orbitItems.filter((item) => Boolean(item.avatarUrl)).length,
    [orbitItems],
  )

  // Render Orbit (1200x1200) or Top 12 Poster (1080x1350)
  useEffect(() => {
    if (orbitItems.length === 0) return
    let cancelled = false

    const timer = window.setTimeout(() => {
      renderOrbitCardCanvas({
        platform,
        layout,
        displayName: displayName.trim() || "YOU",
        centerEmoji: centerEmoji || undefined,
        centerAvatarImage: centerPhoto,
        periodLabel,
        ringSize,
        theme,
        heroMetric,
        heroLabel,
        archetypeTitle,
        percentile: highlightBadge,
        items: orbitItems,
        sharePathLabel: published ? `playbackstats.com${published.path}` : undefined,
        hideWatermark,
        previewWatermark: previewWatermarkLabel,
      })
        .then((generated) => {
          if (cancelled) {
            URL.revokeObjectURL(generated.previewUrl)
            return
          }
          if (prevUrlRef.current) {
            URL.revokeObjectURL(prevUrlRef.current)
          }
          prevUrlRef.current = generated.previewUrl
          setPreview(generated)
          setRenderError(false)
        })
        .catch(() => {
          if (!cancelled) setRenderError(true)
        })
    }, 120)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [
    platform,
    layout,
    displayName,
    centerEmoji,
    centerPhoto,
    periodLabel,
    ringSize,
    theme,
    heroMetric,
    heroLabel,
    archetypeTitle,
    highlightBadge,
    orbitItems,
    published,
    hideWatermark,
    previewWatermarkLabel,
  ])

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current)
    }
  }, [])

  const markDirty = () => {
    setPublished(null)
    setPublishError(null)
  }

  const toggleHidden = (key: string) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else if (candidates.length - next.size > 1) next.add(key)
      return next
    })
    trackEvent("circle_customize", {
      platform,
      control: "hide_entity",
      is_sample: isSample,
    })
    markDirty()
  }

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return
    try {
      const img = await loadUserPhotoFile(file)
      setCenterPhoto(img)
      setCenterEmoji("")
      trackEvent("circle_customize", {
        platform,
        control: "center_avatar",
        value: "photo",
        is_sample: isSample,
      })
    } catch {
      // Ignore unsupported image selection cleanly.
    }
  }

  const exportFilename =
    layout === "top12"
      ? `playbackstats-${platform}-top12.png`
      : layout === "story916"
        ? `playbackstats-${platform}-story-9x16.png`
        : `playbackstats-${platform}-circle-top${orbitItems.length}.png`

  const resetToFreeConfig = (source: "inline" | "modal") => {
    trackEvent("circle_gate_fallback_free", {
      platform,
      reason: gateReason,
      source,
      layout,
      ring_size: ringSize,
      theme,
      hide_watermark: hideWatermark,
      locale,
      is_sample: isSample,
    })
    if (isStory916Locked) setLayout("orbit")
    if (isTop50Locked) setRingSize(24)
    if (isThemeLocked) setTheme(platformMeta.defaultTheme)
    if (isWatermarkLocked) setHideWatermarkOverride(false)
    markDirty()
  }

  const triggerPlusGate = (
    action: "png" | "link",
    actionType: "download" | "copy" | "native_share" | "publish" | "preview_bar",
  ) => {
    trackEvent("circle_plus_gate", {
      platform,
      trigger: `${gateReason}_${action}`,
      action_type: actionType,
      layout,
      ring_size: ringSize,
      theme,
      hide_watermark: hideWatermark,
      locale,
      is_sample: isSample,
    })
    trackEvent("recap_plus_gate_click", {
      platform,
      feature: `circle_${gateReason}`,
      surface: "circle_studio",
      is_sample: isSample,
    })
    const highlightMap: Record<"story916" | "top50" | "theme" | "watermark", string> = {
      story916: `Unlock 9:16 Story ${platformMeta.circleNoun} (1080×1920) & collector themes`,
      top50: `Unlock Top 50 ${platformMeta.circleNoun} & watermark-free PNG`,
      theme: `Unlock ${ORBIT_THEMES[theme].label} collector theme & watermark-free ${platformMeta.circleNoun}`,
      watermark: `Export watermark-free ${platformMeta.circleNoun} & Top 12 PNG`,
    }
    onRequestPlusUpgrade?.({
      previewCardUrl: preview?.previewUrl ?? null,
      contextHighlight: highlightMap[gateReason],
      freeDownloadFallback: () => resetToFreeConfig("modal"),
    })
  }

  const handleDownloadPng = async () => {
    if (requiresPlus) {
      triggerPlusGate("png", "download")
      return
    }
    if (!preview) return
    setImageActionState("downloading")
    try {
      trackEvent("circle_png_download", {
        platform,
        layout,
        ring_size: effectiveLimit,
        theme,
        hide_watermark: hideWatermark,
        has_qr: !hideWatermark,
        has_custom_avatar: Boolean(centerPhoto || centerEmoji),
        hidden_count: hiddenKeys.size,
        locale,
        is_sample: isSample,
      })
      downloadShareCardBlob(preview.blob, exportFilename)
    } finally {
      setImageActionState("idle")
    }
  }

  const handleCopyPng = async () => {
    if (requiresPlus) {
      triggerPlusGate("png", "copy")
      return
    }
    if (!preview) return
    try {
      await copyShareCardBlob(preview.blob)
      trackEvent("circle_png_copy", {
        platform,
        layout,
        ring_size: effectiveLimit,
        theme,
        hide_watermark: hideWatermark,
        has_qr: !hideWatermark,
        locale,
        is_sample: isSample,
      })
      setImageActionState("copied")
    } catch {
      setImageActionState("copy_error")
    }
    window.setTimeout(() => setImageActionState("idle"), 2200)
  }

  const handleNativeSharePng = async () => {
    if (requiresPlus) {
      triggerPlusGate("png", "native_share")
      return
    }
    if (!preview) return
    try {
      const result = await shareShareCardBlob(
        preview.blob,
        exportFilename,
        `My ${periodLabel} ${platformMeta.label} ${platformMeta.circleNoun}`,
        buildOrbitSharePostText({
          platform,
          layout,
          periodLabel,
          items: orbitItems,
          percentile: highlightBadge,
          shareUrl: published?.url,
        }),
      )
      if (result === "shared") {
        trackEvent("circle_native_share", {
          platform,
          layout,
          ring_size: effectiveLimit,
          theme,
          hide_watermark: hideWatermark,
          has_qr: !hideWatermark,
          locale,
          is_sample: isSample,
        })
        setImageActionState("shared")
        window.setTimeout(() => setImageActionState("idle"), 2200)
      }
    } catch {
      // Ignore native share failures cleanly.
    }
  }

  const handlePublishLink = async () => {
    if (requiresPlus) {
      triggerPlusGate("link", "publish")
      return
    }
    setPublishing(true)
    setPublishError(null)
    try {
      const result = await publishOrbitShareLink({
        platform,
        layout,
        displayName: displayName.trim() || "YOU",
        ...(centerEmoji ? { centerEmoji } : {}),
        periodLabel,
        ringSize: layout === "top12" ? 24 : layout === "story916" ? (ringSize === 8 ? 8 : 24) : ringSize,
        theme,
        heroMetric,
        heroLabel,
        archetypeTitle,
        ...(roastLine?.trim() ? { roastLine: roastLine.trim().slice(0, 180) } : {}),
        ...(highlightBadge ? { percentile: highlightBadge } : {}),
        ...(benchmarks.length > 0 ? { percentiles: benchmarks.slice(0, 3) } : {}),
        items: orbitItems,
        isSample,
      })
      setPublished(result)
      trackEvent("circle_link_publish", {
        platform,
        layout,
        ring_size: effectiveLimit,
        theme,
        hidden_count: hiddenKeys.size,
        has_percentile: Boolean(highlightBadge),
        locale,
        is_sample: isSample,
      })
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Could not publish share link")
    } finally {
      setPublishing(false)
    }
  }

  const handleDeleteLink = async () => {
    if (!published) return
    setDeleting(true)
    try {
      const ok = await deleteOrbitShareLink(published.slug, published.deleteToken)
      if (ok) {
        trackEvent("circle_link_delete", { platform, is_sample: isSample })
        setPublished(null)
      }
    } finally {
      setDeleting(false)
    }
  }

  const copyText = async (value: string, target: "url" | "caption") => {
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
        ok = true
      } else {
        ok = legacyCopyText(value)
      }
    } catch {
      ok = legacyCopyText(value)
    }
    if (ok) {
      trackEvent("circle_link_copy", { platform, target, locale, is_sample: isSample })
      setCopiedTarget(target)
      window.setTimeout(() => setCopiedTarget(null), 2200)
    }
  }

  const shareCaption = useMemo(
    () =>
      buildOrbitSharePostText({
        platform,
        layout,
        periodLabel,
        items: orbitItems,
        percentile: highlightBadge,
        shareUrl: published?.url,
      }),
    [platform, layout, periodLabel, orbitItems, highlightBadge, published?.url],
  )

  const openSocialIntent = (channel: "twitter" | "threads") => {
    if (!published) return
    const intentUrl = buildChannelIntentUrl(channel, {
      url: published.url,
      text: buildOrbitSharePostText({
        platform,
        layout,
        periodLabel,
        items: orbitItems,
        percentile: highlightBadge,
      }),
    })
    trackEvent("circle_social_intent", { platform, channel, layout, locale, is_sample: isSample })
    window.open(intentUrl, "_blank", "noopener,noreferrer,width=640,height=600")
  }

  const circleTitle = `Your ${platformMeta.label} ${platformMeta.circleNoun}`

  if (candidates.length === 0) return null

  return (
    <div
      ref={containerRef}
      id={id}
      translate="no"
      className="notranslate scroll-mt-24 space-y-5 rounded-3xl border border-white/[0.1] bg-gradient-to-b from-white/[0.04] to-white/[0.015] p-5 sm:p-7"
    >
      {/* Header + Anonymous Benchmark Toggle */}
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-200">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Creator Orbit · Shareable Circle &amp; Top 12</span>
          </div>
          <h3
            id={headingId}
            className="mt-2.5 text-xl font-semibold tracking-[-0.025em] text-white sm:text-2xl"
          >
            {circleTitle}
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            Your top {platformMeta.entityNoun} arranged by real playback weight. Your history file stays 100% local — we only fetch public avatars and store a redacted summary if you publish a link.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-zinc-300 lg:self-end">
          <input
            type="checkbox"
            checked={submitAnonymous}
            disabled={isSample}
            onChange={(e) => {
              setSubmitAnonymous(e.target.checked)
              trackEvent("circle_customize", {
                platform,
                control: "benchmark_opt",
                value: e.target.checked,
                is_sample: isSample,
              })
            }}
            className="h-3.5 w-3.5 accent-rose-500"
          />
          <span>
            {isSample
              ? "Sample mode (global rank preview)"
              : "Contribute anonymous numbers to global rank"}
          </span>
        </label>
      </div>

      {/* Live Global Percentile Pills */}
      <div className="grid gap-3 sm:grid-cols-3">
        {benchmarksLoading && benchmarks.length === 0 ? (
          <div className="col-span-full flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-xs text-zinc-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>Computing your global percentile ranks…</span>
          </div>
        ) : (
          benchmarks.map((badge) => (
            <div
              key={badge.id}
              className="rounded-2xl border border-white/[0.08] bg-black/35 px-4 py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-zinc-400">
                  {badge.label}
                </span>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                  {formatPercentileRankTag(badge.percentile)}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-white">{badge.headline}</p>
              <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                {badge.valueLabel} · {badge.sampleSize.toLocaleString("en-US")} profiles compared
              </p>
            </div>
          ))
        )}
      </div>

      {/* Main Studio Grid */}
      <div className="grid gap-6 lg:grid-cols-[minmax(300px,460px)_1fr] lg:items-start">
        {/* Left: Live Rendered Preview */}
        <div className="space-y-3">
          <div
            className={`relative flex items-center justify-center overflow-hidden rounded-2xl border border-white/[0.12] bg-[#08080c] ${
              layout === "story916"
                ? "aspect-[9/16] max-h-[540px] w-full"
                : layout === "top12"
                  ? "aspect-[4/5]"
                  : "aspect-square"
            }`}
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.previewUrl}
                alt={`${circleTitle} preview`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-zinc-400">
                <Loader2 className="h-5 w-5 animate-spin text-zinc-300" aria-hidden="true" />
                <span>{renderError ? "Could not render preview" : "Rendering your graphic…"}</span>
              </div>
            )}

            {avatarsLoading && (
              <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3 py-1 text-[11px] text-zinc-200 backdrop-blur">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                <span>Loading public avatars…</span>
              </div>
            )}

            {requiresPlus && preview && (
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2.5 rounded-xl border border-amber-300/45 bg-zinc-950/85 px-3 py-2 shadow-xl shadow-black/60 backdrop-blur-md">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-amber-300">
                    {isStory916Locked
                      ? "Plus Preview · 9:16 Story"
                      : isTop50Locked
                        ? "Plus Preview · Top 50 Orbit"
                        : isThemeLocked
                          ? `Plus Preview · ${ORBIT_THEMES[theme].label}`
                          : "Plus Preview · Watermark-Free"}
                  </p>
                  <p className="truncate text-[11.5px] text-zinc-200">
                    {isStory916Locked
                      ? "1080×1920 IG Story & TikTok ready"
                      : "Clean HD export + all collector themes"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => triggerPlusGate("png", "preview_bar")}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-amber-300 px-3 text-xs font-bold text-zinc-950 transition-colors hover:bg-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
                >
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>Unlock {RECAP_PLUS_PRICE_LABEL}</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span>
              {resolvedAvatarCount > 0
                ? `${resolvedAvatarCount}/${orbitItems.length} public avatars loaded`
                : `Showing ${orbitItems.length} ${platformMeta.entityNoun}`}
            </span>
            <span className="font-mono">
              {layout === "story916"
                ? "1080 × 1920 PNG · 9:16"
                : layout === "top12"
                  ? "1080 × 1350 PNG · 4:5"
                  : "1200 × 1200 PNG · 1:1"}
            </span>
          </div>
        </div>

        {/* Right: Controls + Actions + Published Share Link */}
        <div className="space-y-5">
          {/* Layout Mode Switcher: Orbit vs Top 12 Poster vs 9:16 Story */}
          <div>
            <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
              Layout style
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                aria-pressed={layout === "orbit"}
                onClick={() => {
                  setLayout("orbit")
                  trackEvent("circle_layout_switch", { platform, layout: "orbit", is_sample: isSample })
                  markDirty()
                }}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  layout === "orbit"
                    ? "border-white bg-white text-zinc-950"
                    : "border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]"
                }`}
              >
                <Orbit className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Orbit (1:1)</span>
                {!isPlus && <span className="font-mono text-[10px] opacity-65">FREE</span>}
              </button>
              <button
                type="button"
                aria-pressed={layout === "top12"}
                onClick={() => {
                  setLayout("top12")
                  trackEvent("circle_layout_switch", { platform, layout: "top12", is_sample: isSample })
                  markDirty()
                }}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  layout === "top12"
                    ? "border-white bg-white text-zinc-950"
                    : "border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]"
                }`}
              >
                <Grid2x2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Top 12 (4:5)</span>
                {!isPlus && <span className="font-mono text-[10px] opacity-65">FREE</span>}
              </button>
              <button
                type="button"
                aria-pressed={layout === "story916"}
                onClick={() => {
                  setLayout("story916")
                  trackEvent("circle_layout_switch", { platform, layout: "story916", is_sample: isSample })
                  markDirty()
                }}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  layout === "story916"
                    ? !isPlus
                      ? "border-amber-300/75 bg-amber-400/15 text-amber-50"
                      : "border-white bg-white text-zinc-950"
                    : "border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Story (9:16)</span>
                {!isPlus && <Lock className="h-3 w-3 shrink-0 text-amber-300/90" aria-hidden="true" />}
              </button>
            </div>
          </div>

          {/* Ring Density (Orbit Mode only) */}
          {layout === "orbit" && (
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
                Circle size
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {ORBIT_RING_SIZES.map((size) => {
                  const locked = !isPlus && size === 50
                  const active = ringSize === size
                  const disabled = size > 8 && candidates.length <= 8
                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={active}
                      disabled={disabled}
                      onClick={() => {
                        setRingSize(size)
                        trackEvent("circle_customize", {
                          platform,
                          control: "ring_size",
                          value: size,
                          is_pro: size === 50,
                          is_sample: isSample,
                        })
                        markDirty()
                      }}
                      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                        active
                          ? locked
                            ? "border-amber-300/75 bg-amber-400/15 text-amber-50"
                            : "border-white bg-white text-zinc-950"
                          : "border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]"
                      }`}
                    >
                      <span>Top {size}</span>
                      {locked ? (
                        <Lock className="h-3 w-3 text-amber-300/90" aria-hidden="true" />
                      ) : !isPlus ? (
                        <span className="font-mono text-[10px] opacity-65">FREE</span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Theme Picker: 1 Free Platform Default Dark + 3 Cross-Aesthetic Collector Themes */}
          <div>
            <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
              Theme
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {selectableThemes.map((id) => {
                const palette = ORBIT_THEMES[id]
                const active = theme === id
                const locked = !isPlus && id !== platformMeta.defaultTheme
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setTheme(id)
                      trackEvent("circle_customize", {
                        platform,
                        control: "theme",
                        value: id,
                        is_pro: id !== platformMeta.defaultTheme,
                        is_sample: isSample,
                      })
                      markDirty()
                    }}
                    className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? locked
                          ? "border-amber-300/75 bg-amber-400/15 text-amber-50"
                          : "border-white bg-white/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07]"
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                      style={{ background: palette.swatchBg }}
                      aria-hidden="true"
                    />
                    <span>{palette.label}</span>
                    {locked ? (
                      <Lock className="h-3 w-3 shrink-0 text-amber-300/90" aria-hidden="true" />
                    ) : !isPlus ? (
                      <span className="font-mono text-[10px] opacity-60">FREE</span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Center Label + Local Avatar / Emoji */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={displayNameInputId}
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400"
              >
                Your name / title
              </label>
              <input
                id={displayNameInputId}
                type="text"
                maxLength={24}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value)
                  markDirty()
                }}
                placeholder="YOU or Alex"
                className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/40 focus:outline-none"
              />
            </div>

            {layout !== "top12" && (
              <div>
                <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
                  Center avatar (local only)
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <input
                    ref={avatarInputRef}
                    id={avatarUploadId}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      void handlePhotoUpload(e.target.files?.[0])
                      e.target.value = ""
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-zinc-200 hover:bg-white/12"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{centerPhoto ? "Change photo" : "Photo"}</span>
                  </button>
                  {centerPhoto && (
                    <button
                      type="button"
                      onClick={() => setCenterPhoto(null)}
                      aria-label="Remove center photo"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {!centerPhoto &&
                    CENTER_EMOJI_CHOICES.map((emoji) => {
                      const active = centerEmoji === emoji
                      return (
                        <button
                          key={emoji || "none"}
                          type="button"
                          onClick={() => {
                            setCenterEmoji(emoji)
                            trackEvent("circle_customize", {
                              platform,
                              control: "center_avatar",
                              value: emoji ? "emoji" : "none",
                              is_sample: isSample,
                            })
                            markDirty()
                          }}
                          className={`inline-flex h-10 min-w-9 items-center justify-center rounded-xl border px-2 text-xs transition-colors ${
                            active
                              ? "border-white bg-white/15 text-white"
                              : "border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08]"
                          }`}
                        >
                          {emoji || "Aa"}
                        </button>
                      )
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Privacy Filter */}
          <div className="rounded-2xl border border-white/[0.08] bg-black/25 p-3.5">
            <button
              type="button"
              onClick={() => setShowPrivacyFilter((v) => !v)}
              aria-expanded={showPrivacyFilter}
              className="flex w-full items-center justify-between text-left text-xs font-semibold text-zinc-200"
            >
              <span className="inline-flex items-center gap-2">
                <EyeOff className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                <span>
                  Hide specific {platformMeta.entityNoun} before sharing
                  {hiddenKeys.size > 0 ? ` (${hiddenKeys.size} hidden)` : ""}
                </span>
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                {showPrivacyFilter ? "Hide list" : "Customize"}
              </span>
            </button>

            {showPrivacyFilter && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {candidates.slice(0, 30).map((c) => {
                  const hidden = hiddenKeys.has(c.key)
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => toggleHidden(c.key)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        hidden
                          ? "border-rose-400/35 bg-rose-500/15 text-rose-200 line-through"
                          : "border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/10"
                      }`}
                    >
                      {c.name}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Watermark-Free Plus Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-400/[0.06] px-3 py-2 text-xs font-medium text-amber-100 select-none">
              <input
                type="checkbox"
                checked={hideWatermark}
                onChange={(e) => {
                  const checked = e.target.checked
                  setHideWatermarkOverride(checked)
                  trackEvent("circle_customize", {
                    platform,
                    control: "hide_watermark",
                    value: checked ? "on" : "off",
                    is_sample: isSample,
                  })
                  markDirty()
                }}
                className="h-3.5 w-3.5 rounded accent-amber-300"
              />
              <span>Remove playbackstats.com watermark</span>
              {!isPlus && <Lock className="h-3 w-3 text-amber-300" aria-hidden="true" />}
            </label>
          </div>

          {/* Primary Action Buttons: Publish Link + Download PNG + Copy PNG / Native Share */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handlePublishLink()}
              disabled={publishing || orbitItems.length === 0}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${
                requiresPlus
                  ? "bg-amber-300 text-zinc-950 hover:bg-amber-200"
                  : "bg-white text-zinc-950 hover:bg-zinc-200"
              }`}
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : requiresPlus ? (
                <Lock className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Link2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {requiresPlus
                  ? isStory916Locked
                    ? "Unlock Story Link"
                    : isTop50Locked
                      ? "Unlock Top 50 Link"
                      : isThemeLocked
                        ? `Unlock ${ORBIT_THEMES[theme].label} Link`
                        : "Unlock Clean Share Link"
                  : published
                    ? "Regenerate Share Link"
                    : "Publish Shareable Link"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadPng()}
              disabled={imageActionState === "downloading" || !preview}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${
                requiresPlus
                  ? "border-amber-300/45 bg-amber-400/15 text-amber-100 hover:bg-amber-400/25"
                  : "border-white/15 bg-white/[0.06] text-white hover:bg-white/12"
              }`}
            >
              {imageActionState === "downloading" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : requiresPlus ? (
                <Lock className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {requiresPlus
                  ? isStory916Locked
                    ? "Unlock 9:16 PNG"
                    : isTop50Locked
                      ? "Unlock Top 50 PNG"
                      : isThemeLocked
                        ? `Unlock ${ORBIT_THEMES[theme].label} PNG`
                        : "Unlock Watermark-Free PNG"
                  : layout === "story916"
                    ? "Download 9:16 Story PNG"
                    : layout === "top12"
                      ? "Download Top 12 PNG"
                      : "Download Circle PNG"}
              </span>
            </button>

            {canCopyImage && (
              <button
                type="button"
                onClick={() => void handleCopyPng()}
                disabled={!preview}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  requiresPlus
                    ? "border-amber-300/35 bg-amber-400/[0.08] text-amber-100 hover:bg-amber-400/15"
                    : "border-white/12 bg-white/[0.04] text-zinc-100 hover:bg-white/10"
                }`}
              >
                {requiresPlus ? (
                  <>
                    <Lock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Unlock to Copy PNG</span>
                  </>
                ) : imageActionState === "copied" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    <span>Image copied — paste anywhere</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy PNG image</span>
                  </>
                )}
              </button>
            )}

            {canNativeShare && (
              <button
                type="button"
                onClick={() => void handleNativeSharePng()}
                disabled={!preview}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  requiresPlus
                    ? "border-amber-300/35 bg-amber-400/[0.08] text-amber-100 hover:bg-amber-400/15"
                    : "border-white/12 bg-white/[0.04] text-zinc-100 hover:bg-white/10"
                }`}
              >
                {requiresPlus ? (
                  <>
                    <Lock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Unlock Direct Share</span>
                  </>
                ) : imageActionState === "shared" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    <span>Shared</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share image directly</span>
                  </>
                )}
              </button>
            )}
          </div>

          {requiresPlus && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => resetToFreeConfig("inline")}
                className="text-[11.5px] font-medium text-zinc-500 underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-zinc-200"
              >
                Reset to free export
              </button>
            </div>
          )}

          {publishError && (
            <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
              {publishError}
            </p>
          )}

          {/* Published Link + Dynamic OG Preview + Ready-to-Post Copy */}
          {published && (
            <div className="space-y-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Live shareable page ready (30-day link · delete anytime)</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteLink()}
                  disabled={deleting}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>{deleting ? "Deleting…" : "Delete link"}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/12 bg-black/50 p-2">
                <code className="min-w-0 flex-1 truncate px-2 font-mono text-xs text-white">
                  {published.url}
                </code>
                <button
                  type="button"
                  onClick={() => void copyText(published.url, "url")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
                >
                  {copiedTarget === "url" ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
                <a
                  href={published.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/12"
                >
                  <span>Open</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>

              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400">
                  Dynamic link preview card (X · Threads · WhatsApp · iMessage)
                </span>
                <div className="overflow-hidden rounded-xl border border-white/12 bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={published.ogImageUrl}
                    alt="Dynamic Open Graph link preview"
                    className="aspect-[1200/630] w-full object-cover"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400">
                    Ready-to-post caption
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(shareCaption, "caption")}
                    className="text-xs font-medium text-emerald-300 underline underline-offset-4 hover:text-emerald-200"
                  >
                    {copiedTarget === "caption" ? "Caption copied!" : "Copy caption"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-black/45 p-3 font-sans text-xs leading-5 text-zinc-200">
                  {shareCaption}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openSocialIntent("twitter")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <span>Post on X</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openSocialIntent("threads")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <span>Share on Threads</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
