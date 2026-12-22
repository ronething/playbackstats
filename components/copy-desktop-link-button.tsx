"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Check, Copy, Share2 } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { cn } from "@/lib/utils"

interface CopyDesktopLinkButtonProps {
  url?: string
  label?: string
  copiedLabel?: string
  surface: string
  className?: string
  showNativeShare?: boolean
}

function subscribeNoop(): () => void {
  return () => {}
}

function supportsNativeShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function"
}

let lastAnnouncement = ""

function legacyCopyText(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null
  const field = Object.assign(document.createElement("textarea"), { value: text })
  field.setAttribute("readonly", "")
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0"
  document.body.append(field)
  field.select()
  try {
    return document.execCommand("copy")
  } catch {
    return false
  } finally {
    field.remove()
    previousFocus?.focus?.({ preventScroll: true })
  }
}

export default function CopyDesktopLinkButton({
  url = "https://playbackstats.com/?period=2026#upload",
  label = "Copy link for desktop",
  copiedLabel = "Link copied",
  surface,
  className,
  showNativeShare = false,
}: CopyDesktopLinkButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")
  const [liveMessage, setLiveMessage] = useState("")
  const timerRef = useRef<number | null>(null)
  const canNativeShare = useSyncExternalStore(subscribeNoop, supportsNativeShare, () => false)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const announce = (ok: boolean) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    setStatus(ok ? "copied" : "failed")
    let msg = ok ? copiedLabel : "Copy failed"
    if (msg === lastAnnouncement) msg += "\u00A0"
    lastAnnouncement = msg
    setLiveMessage(msg)
    timerRef.current = window.setTimeout(() => {
      setStatus("idle")
      setLiveMessage("")
    }, 2200)
  }

  const resolveAbsoluteUrl = () =>
    typeof window !== "undefined" && url.startsWith("/")
      ? `${window.location.origin}${url}`
      : url

  const handleCopy = async () => {
    const resolvedUrl = resolveAbsoluteUrl()
    try {
      await navigator.clipboard.writeText(resolvedUrl)
      trackEvent("copy_desktop_link", { surface, method: "clipboard" })
      announce(true)
    } catch {
      const ok = legacyCopyText(resolvedUrl)
      if (ok) trackEvent("copy_desktop_link", { surface, method: "legacy_exec" })
      announce(ok)
    }
  }

  const handleNativeShare = async () => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      await handleCopy()
      return
    }
    try {
      await navigator.share({
        title: "Playback Stats — Local History Analyzer (YouTube, Spotify, Apple Music, TikTok)",
        url: resolveAbsoluteUrl(),
      })
      trackEvent("copy_desktop_link", { surface, method: "native_share" })
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      await handleCopy()
    }
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => void handleCopy()}
        data-copied={status === "copied" ? "" : undefined}
        data-failed={status === "failed" ? "" : undefined}
        className={cn(
          "inline-flex min-h-8 min-w-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white",
          status === "copied" && "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
          status === "failed" && "border-red-400/35 bg-red-500/15 text-red-200",
          className,
        )}
      >
        {status === "copied" ? (
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{status === "copied" ? copiedLabel : status === "failed" ? "Copy failed" : label}</span>
      </button>

      {showNativeShare && canNativeShare && (
        <button
          type="button"
          onClick={() => void handleNativeShare()}
          aria-label="Send link to another device"
          className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] px-2 text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      <span className="sr-only" role="status">
        {liveMessage}
      </span>
    </span>
  )
}
