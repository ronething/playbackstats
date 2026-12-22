export type PromoSurface = "youtube" | "spotify" | "takeout_wait"
export type PromoDestination = "videoeffectsai"

export interface PromoOffer {
  destination: PromoDestination
  href: string
  badge: string
  title: string
  compactText: string
  description: string
  ctaLabel: string
  specs: readonly string[]
  posters: {
    center: string
    left: string
    right: string
    alt: string
  }
}

export function getActivePromoOffer(surface: PromoSurface): PromoOffer {
  const contentTag =
    surface === "spotify"
      ? "spotify_post_export"
      : surface === "takeout_wait"
        ? "takeout_wait_panel"
        : "yt_post_export"
  const medium = surface === "takeout_wait" ? "wait_panel" : "post_export"

  return {
    destination: "videoeffectsai",
    href: `https://videoeffectsai.com/?utm_source=playbackstats&utm_medium=${medium}&utm_campaign=playback_matrix&utm_content=${contentTag}`,
    badge: "VideoEffects AI · Beat-Matched Templates",
    title:
      surface === "spotify"
        ? "Turn 1 photo into a beat-matched music dance video"
        : "Turn 1–3 photos into a viral 9:16 AI dance or cinema clip",
    compactText:
      surface === "takeout_wait"
        ? "Waiting for Takeout? Turn 1 photo into a 9:16 AI video effect with synced audio"
        : "Pair your recap with a 9:16 AI video effect with synced audio",
    description:
      surface === "spotify"
        ? "Loved your Spotify DNA? Drop 1 photo into pre-choreographed beat-matched templates—ready in 9:16 Full HD with synced audio for Reels, TikTok, or Shorts."
        : "Drop 1 to 3 photos into trending 9:16 AI video templates with synced audio and zero watermarks—ready for Shorts, Reels, or TikTok.",
    ctaLabel: "Try VideoEffects AI",
    specs: ["1–3 Photos", "9:16 Full HD", "Synced Audio"],
    posters: {
      center: "/share-art/sp-midnight-audio.webp",
      left: "/share-art/sp-evening-vinyl.webp",
      right: "/share-art/yt-cinema-prism.webp",
      alt: "VideoEffects AI beat-matched vertical video preview",
    },
  }
}
