export type PromoSurface = "youtube" | "youtube_story" | "spotify" | "takeout_wait"
export type PromoDestination = "newyear2027ai" | "videoeffectsai"

export interface PromoOffer {
  destination: PromoDestination
  href: string
  badge: string
  title: string
  compactText: string
  description: string
  ctaLabel: string
  specs: readonly string[]
  accent: "amber" | "violet"
  posters: {
    center: string
    left: string
    right: string
    alt: string
  }
}

const NEW_YEAR_CUTOFF_UTC = Date.UTC(2027, 0, 4, 0, 0, 0)

export function resolvePromoDestination(
  surface: PromoSurface,
  now: Date = new Date(),
): PromoDestination {
  if (surface === "spotify") return "videoeffectsai"
  if (now.getTime() >= NEW_YEAR_CUTOFF_UTC) return "videoeffectsai"
  return "newyear2027ai"
}

export function getActivePromoOffer(
  surface: PromoSurface,
  now: Date = new Date(),
): PromoOffer {
  const destination = resolvePromoDestination(surface, now)

  if (destination === "videoeffectsai") {
    const contentTag =
      surface === "spotify"
        ? "spotify_post_export"
        : surface === "youtube_story"
          ? "yt_story_slide6"
          : surface === "takeout_wait"
            ? "takeout_wait_panel"
            : "yt_post_export"
    const medium =
      surface === "youtube_story"
        ? "story_end"
        : surface === "takeout_wait"
          ? "wait_panel"
          : "post_export"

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
      accent: "violet",
      posters: {
        center: "/share-art/sp-midnight-audio.webp",
        left: "/share-art/sp-evening-vinyl.webp",
        right: "/share-art/yt-cinema-prism.webp",
        alt: "VideoEffects AI beat-matched vertical video preview",
      },
    }
  }

  const contentTag =
    surface === "youtube_story"
      ? "yt_story_slide6"
      : surface === "takeout_wait"
        ? "takeout_wait_panel"
        : "yt_post_export"
  const medium =
    surface === "youtube_story"
      ? "story_end"
      : surface === "takeout_wait"
        ? "wait_panel"
        : "post_export"

  return {
    destination: "newyear2027ai",
    href: `https://newyear2027ai.video/?utm_source=playbackstats&utm_medium=${medium}&utm_campaign=recap_2026&utm_content=${contentTag}`,
    badge: "New Year 2027 AI · 9 Scenes",
    title: "Turn 1 photo into a burning 2026 & 2027 fireworks video",
    compactText:
      surface === "takeout_wait"
        ? "Waiting for Takeout? Turn 1 photo into a 10s Goodbye 2026 fireworks video"
        : "Pair your recap with a 10s 9:16 burning-2026 fireworks intro clip",
    description:
      "Posting your 2026 recap to Shorts, Reels, or TikTok? Drop in one photo to create a 10-second vertical burning-2026 & 2027 fireworks clip with synced celebration audio.",
    ctaLabel: "Create 2027 video",
    specs: ["1 Photo", "9:16 Vertical", "Synced Audio"],
    accent: "amber",
    posters: {
      center: "/promo/newyear2027-fireworks.webp",
      left: "/promo/newyear2027-plans.webp",
      right: "/promo/newyear2027-toast.webp",
      alt: "New Year 2027 AI burning-2026 fireworks video preview",
    },
  }
}
