import {
  buildTikTokShareUrl,
  type TikTokCommentRecord,
  type TikTokDataset,
  type TikTokLikeRecord,
  type TikTokSearchRecord,
  type TikTokShareRecord,
  type TikTokWatchRecord,
} from "./tiktok-analysis.ts"
import type { Locale } from "./i18n.ts"
import type { RoastPreviewResult } from "./roast-schema.ts"

export type TikTokSampleVariant = "heavy" | "lurker"

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeSnowflakeId(pubEpochSec: number, rand: () => number): string {
  const low = BigInt(Math.floor(rand() * 0xffffffff))
  return ((BigInt(Math.floor(pubEpochSec)) << BigInt(32)) | low).toString()
}

const HEAVY_SEARCH_POOL = [
  "matcha latte recipe",
  "tokyo street food vlog",
  "capcut velocity tutorial",
  "cat reaction meme",
  "late night lo-fi beat",
  "minimal desk setup 2026",
  "ramen broth hack",
  "funny pov office skit",
  "ai video prompt tips",
  "summer remix audio",
  "paris hidden cafe travel",
  "iphone camera settings guide",
  "kpop dance choreo slow",
  "viral comedy clip",
  "espresso pour over tutorial",
  "indie concert live clip",
]

const LURKER_SEARCH_POOL = [
  "ai video prompt tips",
  "camera transition vfx tutorial",
  "workflow automation app",
  "trending dance remix audio",
  "cinematic editing guide",
  "minimal desk setup",
  "indie dev launch story",
  "street photography tips",
  "night city timelapse",
  "sound design hack",
]

const HEAVY_COMMENT_POOL = [
  "Wait why did this actually make me cry 😭😭😭",
  "No way I just watched this 4 times in a row 💀",
  "The transition at 0:12 is unreal 🔥🔥",
  "Need the recipe immediately please 😂🙏",
  "Algorithm really saw me awake at 1 AM and chose chaos 😭",
  "Saving this for my weekend trip ✨",
  "Bro unlocked a whole new side quest 💀😂",
  "This audio has been stuck in my head all week 🎵🔥",
  "Okay fine you convinced me to try this 😭✨",
  "How does the editing look this clean 🤯🔥",
]

function buildHeavySampleDataset(): TikTokDataset {
  const rand = mulberry32(20261219)
  const watchHistory: TikTokWatchRecord[] = []
  const likes: TikTokLikeRecord[] = []
  const comments: TikTokCommentRecord[] = []
  const shares: TikTokShareRecord[] = []
  const searches: TikTokSearchRecord[] = []

  // Build 185+ active days across 2025-11-15 -> 2026-12-15 in the viewer's local clock
  // (equals UTC in TZ=UTC tests, and peaks at 22:00 locally in every timezone)
  const startLocal = new Date(2025, 10, 15, 0, 0, 0).getTime()
  const totalSpanDays = 395

  // Pool of recurring viral video IDs for realistic rewatches
  const recurringVideos: Array<{ id: string; pubSec: number }> = []
  for (let i = 0; i < 42; i += 1) {
    const pubSec = Math.floor((startLocal + rand() * 340 * 86_400_000) / 1000)
    recurringVideos.push({ id: makeSnowflakeId(pubSec, rand), pubSec })
  }
  const oldestArchiveId = makeSnowflakeId(Math.floor(Date.UTC(2022, 4, 18, 12, 0, 0) / 1000), rand)

  let insertedOldest = false

  for (let dayOffset = 0; dayOffset < totalSpanDays; dayOffset += 1) {
    // Active ~62% of days (including a guaranteed 19-day streak in Nov 2026)
    const inStreakWindow = dayOffset >= 355 && dayOffset <= 373
    if (!inStreakWindow && rand() > 0.62) continue

    const dayBaseMs = startLocal + dayOffset * 86_400_000
    const sessionCount = 1 + (rand() > 0.38 ? 1 : 0) + (rand() > 0.78 ? 1 : 0)

    for (let s = 0; s < sessionCount; s += 1) {
      // Peak around 21:00–23:00 and midday 12:00–14:00 (UTC-aligned for neutral display, works cleanly in any local TZ)
      const rHour = rand()
      let hour = 22
      if (rHour < 0.24) hour = 22
      else if (rHour < 0.42) hour = 23
      else if (rHour < 0.54) hour = 0
      else if (rHour < 0.68) hour = 13
      else if (rHour < 0.80) hour = 18
      else if (rHour < 0.90) hour = 20
      else hour = Math.floor(rand() * 14) + 8

      const minute = Math.floor(rand() * 55)
      let cursorMs = dayBaseMs + hour * 3_600_000 + minute * 60_000
      const sessionLen =
        dayOffset === 366 && s === 0
          ? 148 // Showcase binge marathon
          : Math.max(8, Math.floor(14 + rand() * 38))

      for (let v = 0; v < sessionLen; v += 1) {
        let videoId: string
        if (!insertedOldest && dayOffset > 200) {
          videoId = oldestArchiveId
          insertedOldest = true
        } else if (rand() < 0.045) {
          const picked = recurringVideos[Math.floor(rand() * recurringVideos.length)]
          videoId = picked.id
        } else {
          // Mix of fresh (<24h), trending (1-7d), wave (7-30d), evergreen (30-365d)
          const ageRoll = rand()
          let ageSec: number
          if (ageRoll < 0.16) ageSec = 900 + rand() * 82_000
          else if (ageRoll < 0.52) ageSec = 86_400 + rand() * 6 * 86_400
          else if (ageRoll < 0.78) ageSec = 7 * 86_400 + rand() * 23 * 86_400
          else if (ageRoll < 0.96) ageSec = 30 * 86_400 + rand() * 300 * 86_400
          else ageSec = 380 * 86_400 + rand() * 400 * 86_400
          const pubSec = Math.floor(cursorMs / 1000 - ageSec)
          videoId = makeSnowflakeId(pubSec, rand)
        }

        const link = buildTikTokShareUrl(videoId)
        watchHistory.push({ timestamp: cursorMs, videoId, link })

        // Like ~9.5% of videos with realistic 4-45s time-to-like
        if (rand() < 0.095) {
          const likeDelayMs = Math.floor((4 + rand() * 40) * 1000)
          likes.push({ timestamp: cursorMs + likeDelayMs, videoId, link })
        }
        // Comment ~2.1% of videos
        if (rand() < 0.021 && comments.length < 260) {
          comments.push({
            timestamp: cursorMs + Math.floor((12 + rand() * 50) * 1000),
            text: HEAVY_COMMENT_POOL[Math.floor(rand() * HEAVY_COMMENT_POOL.length)],
          })
        }
        // Share ~1.2% of videos
        if (rand() < 0.012) {
          shares.push({ timestamp: cursorMs + 15_000, link })
        }

        // Realistic swipe cadence (median ~13s, ~24% <=5s)
        const paceRoll = rand()
        let gapSec: number
        if (paceRoll < 0.02) gapSec = 0
        else if (paceRoll < 0.26) gapSec = 1 + Math.floor(rand() * 5)
        else if (paceRoll < 0.58) gapSec = 6 + Math.floor(rand() * 10)
        else if (paceRoll < 0.80) gapSec = 16 + Math.floor(rand() * 15)
        else if (paceRoll < 0.94) gapSec = 31 + Math.floor(rand() * 30)
        else gapSec = 61 + Math.floor(rand() * 90)

        cursorMs += gapSec * 1000
      }

      if (rand() < 0.34 && searches.length < 150) {
        searches.push({
          timestamp: cursorMs - 20_000,
          term: HEAVY_SEARCH_POOL[Math.floor(rand() * HEAVY_SEARCH_POOL.length)],
        })
      }
    }
  }

  return {
    watchHistory,
    searches,
    likes,
    comments,
    shares,
    postTimestamps: [
      Date.UTC(2026, 2, 12, 16, 20, 0),
      Date.UTC(2026, 7, 4, 19, 45, 0),
    ],
    hashtags: ["#fyp", "#travelvlog", "#coffee", "#capcut", "#desksetup"],
    followingCount: 184,
    liveWatchCount: 19,
    schemaVariant: "merged",
    sourceFiles: ["sample-heavy-2026-part1.zip", "sample-heavy-2026-part2.zip"],
    mergedExportCount: 2,
    ignoredFiles: 0,
    duplicateWatchesRemoved: 118,
    droppedPii: [
      { id: "profile_info", label: "Profile Info (email, phone, DOB)", count: 6 },
      { id: "login_history", label: "Login History & IP addresses", count: 142 },
      { id: "device_status", label: "Device & Ad IDs (IDFA / GAID / UID)", count: 18 },
      { id: "direct_messages", label: "Direct Messages", count: 9 },
      { id: "tako_chat", label: "Tako AI Chat History", count: 4 },
    ],
    sampleVariant: "heavy",
  }
}

function buildLurkerSampleDataset(): TikTokDataset {
  const rand = mulberry32(20260919)
  const watchHistory: TikTokWatchRecord[] = []
  const searches: TikTokSearchRecord[] = []

  // ~70-day window (2026-10-08 -> 2026-12-16) in local clock so peak stays at 17:00/22:00 everywhere
  const startLocal = new Date(2026, 9, 8, 0, 0, 0).getTime()
  const activeDayOffsets = [
    0, 1, 2, 5, 6, 9, 10, 11, 12, 13, 17, 19, 22, 26, 27, 30, 34, 38, 42, 47, 53, 58, 63, 68,
  ]

  const postTimestamps = [
    new Date(2026, 9, 20, 11, 10, 0).getTime(),
    new Date(2026, 10, 4, 14, 25, 0).getTime(),
    new Date(2026, 11, 2, 9, 40, 0).getTime(),
  ]
  const selfVideoIds = postTimestamps.map((ts) => makeSnowflakeId(Math.floor(ts / 1000) + 12, rand))

  const recurringIds: string[] = []
  for (let i = 0; i < 16; i += 1) {
    const pubSec = Math.floor((Date.UTC(2026, 7, 10) + rand() * 80 * 86_400_000) / 1000)
    recurringIds.push(makeSnowflakeId(pubSec, rand))
  }
  const oldestArchiveId = makeSnowflakeId(Math.floor(Date.UTC(2023, 6, 14, 10, 0, 0) / 1000), rand)
  const throwbackLikedId = makeSnowflakeId(Math.floor(Date.UTC(2025, 3, 18, 12, 0, 0) / 1000), rand)

  let insertedSpecial = false

  for (const offset of activeDayOffsets) {
    const dayBaseMs = startLocal + offset * 86_400_000
    const sessionsToday = offset === 6 || offset === 26 ? 2 : 1

    for (let s = 0; s < sessionsToday; s += 1) {
      const hour = s === 0 ? (rand() < 0.6 ? 17 : 22) : 23
      let cursorMs = dayBaseMs + hour * 3_600_000 + Math.floor(rand() * 30) * 60_000
      const count = offset === 26 && s === 0 ? 96 : offset === 6 && s === 0 ? 78 : Math.floor(22 + rand() * 26)

      for (let v = 0; v < count; v += 1) {
        let videoId: string
        if (!insertedSpecial && offset === 5 && v === 2) {
          videoId = oldestArchiveId
          insertedSpecial = true
        } else if (offset === 10 && v === 4) {
          videoId = throwbackLikedId
        } else if (v === 1 && offset === 12) {
          videoId = selfVideoIds[0]
        } else if (v === 2 && offset === 27) {
          videoId = selfVideoIds[1]
        } else if (rand() < 0.04) {
          videoId = recurringIds[Math.floor(rand() * recurringIds.length)]
        } else {
          const ageRoll = rand()
          const ageSec =
            ageRoll < 0.14
              ? 1800 + rand() * 75_000
              : ageRoll < 0.50
                ? 86_400 + rand() * 6 * 86_400
                : ageRoll < 0.78
                  ? 7 * 86_400 + rand() * 23 * 86_400
                  : 30 * 86_400 + rand() * 280 * 86_400
          videoId = makeSnowflakeId(Math.floor(cursorMs / 1000 - ageSec), rand)
        }

        watchHistory.push({
          timestamp: cursorMs,
          videoId,
          link: buildTikTokShareUrl(videoId),
        })

        // Fast scroller cadence (median ~7s, ~43% <=5s)
        const r = rand()
        const gapSec =
          r < 0.03
            ? 0
            : r < 0.44
              ? 1 + Math.floor(rand() * 5)
              : r < 0.70
                ? 6 + Math.floor(rand() * 10)
                : r < 0.86
                  ? 16 + Math.floor(rand() * 15)
                  : r < 0.96
                    ? 31 + Math.floor(rand() * 30)
                    : 61 + Math.floor(rand() * 80)

        cursorMs += gapSec * 1000
      }

      if (searches.length < 64) {
        for (let q = 0; q < 2; q += 1) {
          searches.push({
            timestamp: cursorMs - (q + 1) * 15_000,
            term: LURKER_SEARCH_POOL[Math.floor(rand() * LURKER_SEARCH_POOL.length)],
          })
        }
      }
    }
  }

  // Two throwback likes from 18 months earlier (tests negative Time-to-Like guardrail!)
  const likes: TikTokLikeRecord[] = [
    {
      timestamp: Date.UTC(2025, 3, 20, 8, 12, 0),
      videoId: throwbackLikedId,
      link: buildTikTokShareUrl(throwbackLikedId),
    },
    {
      timestamp: Date.UTC(2025, 3, 24, 15, 45, 0),
      videoId: makeSnowflakeId(Math.floor(Date.UTC(2025, 3, 15, 0, 0, 0) / 1000), rand),
      link: buildTikTokShareUrl("7493342188210441100"),
    },
  ]

  return {
    watchHistory,
    searches,
    likes,
    comments: [],
    shares: [],
    postTimestamps,
    hashtags: ["#indiedev", "#vfx", "#tutorial", "#design", "#workflow"],
    followingCount: 9,
    liveWatchCount: 1,
    schemaVariant: "2026-modernized",
    sourceFiles: ["sample-silent-scroller-2026.zip"],
    mergedExportCount: 1,
    ignoredFiles: 0,
    duplicateWatchesRemoved: 0,
    droppedPii: [
      { id: "profile_info", label: "Profile Info (email, phone, DOB)", count: 6 },
      { id: "login_history", label: "Login History & IP addresses", count: 96 },
      { id: "device_status", label: "Device & Ad IDs (IDFA / GAID / UID)", count: 14 },
      { id: "tako_chat", label: "Tako AI Chat History", count: 1 },
      { id: "post_signed_urls", label: "Signed Post CDN URLs", count: 3 },
    ],
    sampleVariant: "lurker",
  }
}

let cachedHeavy: TikTokDataset | null = null
let cachedLurker: TikTokDataset | null = null

export function createSampleTikTokDataset(variant: TikTokSampleVariant = "heavy"): TikTokDataset {
  if (variant === "lurker") {
    if (!cachedLurker) cachedLurker = buildLurkerSampleDataset()
    return cachedLurker
  }
  if (!cachedHeavy) cachedHeavy = buildHeavySampleDataset()
  return cachedHeavy
}

export const TIKTOK_SAMPLE_ROASTS: Record<Locale, RoastPreviewResult> = {
  en: {
    badge: "Midnight Algorithm Regular",
    teaserLines: [
      "You swiped past nearly a quarter of TikTok in under 5 seconds — yet still got pulled into a 148-video marathon when the hook landed.",
      "Peaking at 10 PM with a 19-day streak proves your bedtime is purely decorative once the For You page warms up.",
    ],
    verdict: "Fast thumb, zero chill after 10 PM, permanently coached by the For You page.",
  },
  de: {
    badge: "Mitternachts-Swipe-Veteran",
    teaserLines: [
      "Fast ein Viertel aller Clips wischst du in unter 5 Sekunden weg – und landest trotzdem in einem 148-Video-Marathon.",
      "Dein Peak um 22 Uhr und eine 19-Tage-Serie zeigen klar: Schlafenszeit ist bei dir nur eine vage Empfehlung.",
    ],
    verdict: "Schneller Daumen, ab 22 Uhr im Tunnel, komplett vom Algorithmus trainiert.",
  },
  fr: {
    badge: "Noctambule du For You",
    teaserLines: [
      "Vous zappez presque un quart des vidéos en moins de 5 secondes, mais vous enchaînez quand même des marathons de 148 TikToks.",
      "Un pic à 22 h et 19 jours d’affilée : clairement, l’heure du coucher reste purement théorique.",
    ],
    verdict: "Pouce rapide, zéro limite après 22 h, fidèle au fil Pour Toi.",
  },
  es: {
    badge: "Maratonista Nocturno del Feed",
    teaserLines: [
      "Deslizas casi un cuarto de los videos en menos de 5 segundos, pero igual terminas en maratones de 148 TikToks seguidos.",
      "Tu pico a las 10 PM y una racha de 19 días dejan claro que dormir es opcional cuando el algoritmo acierta.",
    ],
    verdict: "Pulgar veloz, cero frenos tras las 10 PM, 100% moldeado por el Para Ti.",
  },
  ja: {
    badge: "深夜スワイプ常連ウォッチャー",
    teaserLines: [
      "約4分の1の動画を5秒以内で即スキップするのに、刺さった瞬間には148本連続マラソンへ突入する極端な視聴スタイルです。",
      "22時ピークと19日連続記録が、おすすめ欄のせいで就寝予定が崩壊している証拠です。",
    ],
    verdict: "爆速スワイプと深夜の沼、完全におすすめ欄に飼い慣らされた視聴DNA。",
  },
}
