"use client"

import { ArrowUpRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"

interface SpotifyPrivacyLinkProps {
  surface: string
  locale?: Locale
  label?: string
  className?: string
}

export default function SpotifyPrivacyLink({
  surface,
  locale = "en",
  label = "Open Spotify Account Privacy",
  className = "bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]",
}: SpotifyPrivacyLinkProps) {
  return (
    <Button asChild className={className}>
      <a
        href="https://www.spotify.com/account/privacy/"
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackEvent("spotify_privacy_outbound_click", {
            platform: "spotify",
            surface,
            locale,
          })
        }
      >
        <span>{label}</span>
        <ArrowUpRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </a>
    </Button>
  )
}
