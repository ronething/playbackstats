"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Check, Copy, ExternalLink, MessageCircle, Share2, X } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  buildAttributedShareUrl,
  buildChannelIntentUrl,
  buildShareMessage,
  isInAppBrowser,
  legacyCopyText,
  type IntentShareChannel,
  type SocialSharePlatform,
} from "@/lib/social-share"

interface SocialShareBarProps {
  platform: SocialSharePlatform
  baseUrl: string
  locale?: Locale
  archetypeTitle?: string | null
  isSample?: boolean
}

function subscribeNoop(): () => void {
  return () => {}
}

function supportsNativeShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function"
}

function detectInApp(): boolean {
  return isInAppBrowser()
}

let lastAnnouncement = ""

const SECONDARY_NETWORKS: readonly {
  channel: Exclude<IntentShareChannel, "messages">
  label: string
}[] = [
  { channel: "whatsapp", label: "WhatsApp" },
  { channel: "twitter", label: "X" },
  { channel: "threads", label: "Threads" },
  { channel: "reddit", label: "Reddit" },
  { channel: "facebook", label: "Facebook" },
]

export default function SocialShareBar({
  platform,
  baseUrl,
  locale = "en",
  archetypeTitle,
  isSample = false,
}: SocialShareBarProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle")
  const [shareStatus, setShareStatus] = useState<"idle" | "shared">("idle")
  const [manualCopyUrl, setManualCopyUrl] = useState<string | null>(null)
  const [liveMessage, setLiveMessage] = useState("")
  const timerRef = useRef<number | null>(null)

  const canNativeShare = useSyncExternalStore(subscribeNoop, supportsNativeShare, () => false)
  const inAppBrowser = useSyncExternalStore(subscribeNoop, detectInApp, () => false)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const shareText = buildShareMessage({ platform, archetypeTitle, isSample })
  const shareTitle =
    platform === "spotify"
      ? "Playback Stats — Spotify Listening DNA"
      : platform === "youtube-music"
        ? "Playback Stats — YouTube Music Listening DNA"
        : platform === "apple-music"
          ? "Playback Stats — Apple Music Listening DNA"
          : platform === "tiktok"
            ? "Playback Stats — TikTok Scrolling DNA"
            : platform === "netflix"
              ? "Playback Stats — Netflix Viewing DNA"
              : "Playback Stats — YouTube Viewing DNA"

  const announce = (message: string) => {
    let next = message
    if (next === lastAnnouncement) next += "\u00A0"
    lastAnnouncement = next
    setLiveMessage(next)
  }

  const scheduleReset = (resetFn: () => void) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      resetFn()
      setLiveMessage("")
    }, 2400)
  }

  const copyLink = async () => {
    const url = buildAttributedShareUrl(baseUrl, "copy")
    trackEvent("social_link_share", { platform, network: "copy", locale })

    if (inAppBrowser) {
      setManualCopyUrl(url)
      announce("Link ready to copy")
      return
    }

    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
        ok = true
      } else {
        ok = legacyCopyText(url)
      }
    } catch {
      ok = legacyCopyText(url)
    }

    if (ok) {
      setCopyStatus("copied")
      setManualCopyUrl(null)
      announce("Link copied")
      scheduleReset(() => setCopyStatus("idle"))
    } else {
      setCopyStatus("failed")
      setManualCopyUrl(url)
      announce("Copy failed — select link manually")
      scheduleReset(() => setCopyStatus("idle"))
    }
  }

  const triggerNativeShare = async () => {
    const url = buildAttributedShareUrl(baseUrl, "native")
    trackEvent("social_link_share", { platform, network: "native", locale })

    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      await copyLink()
      return
    }

    try {
      await navigator.share({ title: shareTitle, text: shareText, url })
      setShareStatus("shared")
      announce("Shared")
      scheduleReset(() => setShareStatus("idle"))
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      await copyLink()
    }
  }

  const openIntent = (channel: IntentShareChannel) => {
    const url = buildAttributedShareUrl(baseUrl, channel)
    const intentUrl = buildChannelIntentUrl(channel, { url, text: shareText })
    trackEvent("social_link_share", { platform, network: channel, locale })

    if (channel === "messages") {
      const link = document.createElement("a")
      link.href = intentUrl
      link.rel = "noopener"
      document.body.appendChild(link)
      link.click()
      link.remove()
      return
    }

    window.open(intentUrl, "_blank", "noopener,noreferrer,width=640,height=600")
  }

  const isSpotify = platform === "spotify"
  const primaryButtonClass = isSpotify
    ? "bg-[#1DB954] text-zinc-950 hover:bg-[#1ed760]"
    : "bg-white text-zinc-950 hover:bg-zinc-200"

  const secondaryAccentHover = isSpotify
    ? "hover:text-emerald-300"
    : "hover:text-rose-200"

  const subtitle =
    platform === "spotify"
      ? "Shares the public Playback Stats link only — your Spotify files stay private in this browser."
      : platform === "youtube-music"
        ? "Shares the public Playback Stats link only — your YouTube Music history stays private in this browser."
        : platform === "apple-music"
          ? "Shares the public Playback Stats link only — your Apple Music files stay private in this browser."
          : platform === "tiktok"
            ? "Shares the public Playback Stats link only — your TikTok export stays private in this browser."
            : platform === "netflix"
              ? "Shares the public Playback Stats link only — your Netflix export stays private in this browser."
              : "Shares the public Playback Stats link only — your YouTube history stays private in this browser."

  return (
    <div
      translate="no"
      className="notranslate rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-white">Share Playback Stats with friends</h3>
          <p className="mt-1 text-xs leading-5 text-zinc-400">{subtitle}</p>
        </div>

        {/* Tier 1 + Tier 2: Primary CTA + Private-Chat Quick Actions */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:shrink-0">
          {canNativeShare ? (
            <>
              <button
                type="button"
                onClick={() => void triggerNativeShare()}
                className={`col-span-2 inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors sm:col-span-1 sm:w-auto ${primaryButtonClass}`}
              >
                {shareStatus === "shared" ? (
                  <span key="sb-shared" className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Shared</span>
                  </span>
                ) : (
                  <span key="sb-share" className="inline-flex items-center gap-1.5">
                    <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Share link</span>
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => void copyLink()}
                data-copied={copyStatus === "copied" ? "" : undefined}
                data-failed={copyStatus === "failed" ? "" : undefined}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/[0.05] px-3.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/10"
              >
                {copyStatus === "copied" ? (
                  <span key="sb-copied" className="inline-flex items-center gap-1.5 text-emerald-300">
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Copied</span>
                  </span>
                ) : (
                  <span key="sb-copy" className="inline-flex items-center gap-1.5">
                    <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Copy link</span>
                  </span>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void copyLink()}
              data-copied={copyStatus === "copied" ? "" : undefined}
              data-failed={copyStatus === "failed" ? "" : undefined}
              className={`inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${primaryButtonClass}`}
            >
              {copyStatus === "copied" ? (
                <span key="sb-pcopied" className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Link copied</span>
                </span>
              ) : (
                <span key="sb-pcopy" className="inline-flex items-center gap-1.5">
                  <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Copy share link</span>
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => openIntent("messages")}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/[0.05] px-3.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/10"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Messages</span>
          </button>
        </div>
      </div>

      {/* Tier 3: Understated Public Social Text Links (zero third-party icon SDKs) */}
      <div className="mt-4 flex flex-col gap-2 border-t border-white/[0.06] pt-3.5 text-xs text-zinc-400 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-500">
          Or share via
        </span>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
          {SECONDARY_NETWORKS.map((item) => (
            <button
              key={item.channel}
              type="button"
              onClick={() => openIntent(item.channel)}
              className={`inline-flex min-h-7 items-center gap-1 text-xs font-medium text-zinc-300 underline decoration-white/25 underline-offset-4 transition-colors ${secondaryAccentHover}`}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* In-App WebView Guidance (Instagram / TikTok / Snapchat / Facebook) */}
      {inAppBrowser && (
        <p className="mt-3 flex items-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-400/[0.08] px-3 py-2 text-[11px] leading-4 text-amber-100">
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
          <span>
            In Instagram or TikTok? If a share or PNG download button does nothing, tap ••• and choose Open in browser.
          </span>
        </p>
      )}

      {/* Manual Select-All Copy Fallback (In-App WebViews or Clipboard Denied) */}
      {manualCopyUrl && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/15 bg-black/40 px-3 py-2">
          <code className="min-w-0 flex-1 select-all break-all font-mono text-xs text-zinc-100">
            {manualCopyUrl}
          </code>
          <button
            type="button"
            onClick={() => setManualCopyUrl(null)}
            aria-label="Dismiss manual copy link"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <span className="sr-only" role="status">
        {liveMessage}
      </span>
    </div>
  )
}
