import {
  analyzeAppleMusicDataset,
  type AppleMusicDataset,
  type AppleMusicDeviceType,
  type AppleMusicFavoriteItem,
  type AppleMusicGenreSession,
  type AppleMusicLyricEvent,
  type AppleMusicPlayEvent,
  type AppleMusicSubscriptionOrder,
} from "./apple-music-analysis.ts"

interface SampleCatalogTrack {
  trackId: string
  artist: string
  song: string
  album: string
  avgMs: number
  weight: number
  artworkUrl: string
  genres: string[]
  forgotten?: boolean
}

// Live-verified official Apple Music (mzstatic.com) high-resolution album artwork URLs
export const SAMPLE_APPLE_MUSIC_CATALOG: readonly SampleCatalogTrack[] = [
  {
    trackId: "1657869393",
    artist: "SZA",
    song: "Kill Bill",
    album: "SOS",
    avgMs: 153_946,
    weight: 18,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/bd/3b/a9/bd3ba9fb-9609-144f-bcfe-ead67b5f6ab3/196589564931.jpg/600x600bb.jpg",
    genres: ["R&B/Soul", "Pop"],
  },
  {
    trackId: "1657869398",
    artist: "SZA",
    song: "Snooze",
    album: "SOS",
    avgMs: 201_800,
    weight: 13,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/bd/3b/a9/bd3ba9fb-9609-144f-bcfe-ead67b5f6ab3/196589564931.jpg/600x600bb.jpg",
    genres: ["R&B/Soul", "Pop"],
  },
  {
    trackId: "1649434004",
    artist: "Taylor Swift",
    song: "Anti-Hero",
    album: "Midnights",
    avgMs: 200_690,
    weight: 16,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/67/b5/01/67b501d5-362e-797e-7dbd-942b9e273084/22UM1IM24801.rgb.jpg/600x600bb.jpg",
    genres: ["Pop", "Alternative"],
  },
  {
    trackId: "1649434008",
    artist: "Taylor Swift",
    song: "Midnight Rain",
    album: "Midnights",
    avgMs: 174_782,
    weight: 11,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/67/b5/01/67b501d5-362e-797e-7dbd-942b9e273084/22UM1IM24801.rgb.jpg/600x600bb.jpg",
    genres: ["Pop"],
  },
  {
    trackId: "1739659142",
    artist: "Billie Eilish",
    song: "BIRDS OF A FEATHER",
    album: "HIT ME HARD AND SOFT",
    avgMs: 210_373,
    weight: 16,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/92/9f/69/929f69f1-9977-3a44-d674-11f70c852d1b/24UMGIM36186.rgb.jpg/600x600bb.jpg",
    genres: ["Alternative", "Pop"],
  },
  {
    trackId: "1739659144",
    artist: "Billie Eilish",
    song: "LUNCH",
    album: "HIT ME HARD AND SOFT",
    avgMs: 179_586,
    weight: 9,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/92/9f/69/929f69f1-9977-3a44-d674-11f70c852d1b/24UMGIM36186.rgb.jpg/600x600bb.jpg",
    genres: ["Alternative", "Pop"],
  },
  {
    trackId: "1499378108",
    artist: "The Weeknd",
    song: "Blinding Lights",
    album: "After Hours",
    avgMs: 200_040,
    weight: 14,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/2b/b9/fe/2bb9fef5-d7f3-8345-25a9-db0e79fde4e4/20UMGIM11048.rgb.jpg/600x600bb.jpg",
    genres: ["R&B/Soul", "Pop"],
  },
  {
    trackId: "1781270323",
    artist: "Kendrick Lamar",
    song: "luther",
    album: "GNX",
    avgMs: 177_598,
    weight: 14,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/50/c2/cc/50c2cc95-3658-9417-0d4b-831abde44ba1/24UM1IM28978.rgb.jpg/600x600bb.jpg",
    genres: ["Hip-Hop/Rap"],
  },
  {
    trackId: "617154241",
    artist: "Daft Punk",
    song: "Instant Crush (feat. Julian Casablancas)",
    album: "Random Access Memories",
    avgMs: 337_560,
    weight: 11,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e8/43/5f/e8435ffa-b6b9-b171-40ab-4ff3959ab661/886443919266.jpg/600x600bb.jpg",
    genres: ["Electronic", "Dance"],
    forgotten: true,
  },
  {
    trackId: "1109715168",
    artist: "Radiohead",
    song: "Weird Fishes / Arpeggi",
    album: "In Rainbows",
    avgMs: 318_186,
    weight: 10,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/600x600bb.jpg",
    genres: ["Alternative", "Indie Rock"],
    forgotten: true,
  },
  {
    trackId: "1645071249",
    artist: "Fred again..",
    song: "Delilah (pull me out of this)",
    album: "Actual Life 3",
    avgMs: 250_533,
    weight: 9,
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/0f/0d/2c/0f0d2c88-d352-9726-2c88-d3529726/5054197487613.jpg/600x600bb.jpg",
    genres: ["Electronic", "Dance"],
  },
]

export function getSampleAppleMusicArtworkMap(): Record<string, string> {
  const map: Record<string, string> = {}
  for (const item of SAMPLE_APPLE_MUSIC_CATALOG) {
    map[item.trackId] = item.artworkUrl
  }
  // Safe fallback for Fred again.. verified URL from lookup
  map["1645071249"] =
    "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/90/52/6e/90526e94-89c7-8387-458f-1972f7995d48/1200214495824.jpg/600x600bb.jpg"
  return map
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createSampleAppleMusicDataset(): AppleMusicDataset {
  const rand = mulberry32(20261222)
  const plays: AppleMusicPlayEvent[] = []
  const lyrics: AppleMusicLyricEvent[] = []
  const genreSessions: AppleMusicGenreSession[] = []

  const totalWeight = SAMPLE_APPLE_MUSIC_CATALOG.reduce((s, t) => s + t.weight, 0)
  const activeTracks = SAMPLE_APPLE_MUSIC_CATALOG.filter((t) => !t.forgotten)
  const activeWeight = activeTracks.reduce((s, t) => s + t.weight, 0)

  const pickTrack = (allowForgotten: boolean): SampleCatalogTrack => {
    const pool = allowForgotten ? SAMPLE_APPLE_MUSIC_CATALOG : activeTracks
    let target = rand() * (allowForgotten ? totalWeight : activeWeight)
    for (const item of pool) {
      target -= item.weight
      if (target <= 0) return item
    }
    return pool[0]
  }

  // Span Jan 2021 – Dec 2026 with realistic peaks (2023/2026 high, 2024 lighter -> fun ROI contrast!)
  const startMs = Date.UTC(2021, 0, 4, 12, 0, 0)
  const endMs = Date.UTC(2026, 11, 16, 22, 0, 0)
  const dayMs = 86_400_000
  const totalDays = Math.floor((endMs - startMs) / dayMs)

  for (let offset = 0; offset <= totalDays; offset += 1) {
    const dayDate = new Date(startMs + offset * dayMs)
    const year = dayDate.getUTCFullYear()
    const month = dayDate.getUTCMonth() + 1
    const dom = dayDate.getUTCDate()
    const dow = (dayDate.getUTCDay() + 6) % 7
    const localDate = `${year}-${String(month).padStart(2, "0")}-${String(dom).padStart(2, "0")}`

    // Build a 68-day streak in autumn 2026
    const inStreak = offset >= totalDays - 74 && offset <= totalDays - 7
    const activeProb = inStreak
      ? 1
      : year === 2026
        ? 0.78
        : year === 2025
          ? 0.68
          : year === 2024
            ? 0.24 // intentionally lighter year so ROI comparison pops!
            : year === 2023
              ? 0.82
              : 0.56
    if (rand() > activeProb) continue

    const isPeakDay = localDate === "2026-10-16"
    const countToday = isPeakDay
      ? 46
      : year === 2024
        ? 1 + Math.floor(rand() * 2)
        : 2 + Math.floor(rand() * (year === 2026 || year === 2023 ? 6 : 4))

    const allowForgotten = year <= 2024

    for (let i = 0; i < countToday; i += 1) {
      const tr = isPeakDay && i < 12 ? SAMPLE_APPLE_MUSIC_CATALOG[0] : pickTrack(allowForgotten)

      // Hour distribution: strong weekday evening + Friday 9 PM peak
      let hour: number
      const rH = rand()
      if (dow >= 4 && rH < 0.34) hour = 20 + Math.floor(rand() * 3)
      else if (rH < 0.28) hour = 18 + Math.floor(rand() * 4)
      else if (rH < 0.68) hour = 9 + Math.floor(rand() * 9)
      else if (rH < 0.86) hour = 22 + Math.floor(rand() * 2)
      else hour = Math.floor(rand() * 2)

      // Device shift over time: iPhone dominant early -> HomePod surges in 2025-2026
      const rDev = rand()
      let device: AppleMusicDeviceType
      if (year >= 2025) {
        device = rDev < 0.62 ? "HOMEPOD" : rDev < 0.86 ? "IPHONE" : rDev < 0.96 ? "MACINTOSH" : "IPAD"
      } else if (year >= 2023) {
        device = rDev < 0.52 ? "IPHONE" : rDev < 0.82 ? "HOMEPOD" : rDev < 0.96 ? "MACINTOSH" : "WATCH"
      } else {
        device = rDev < 0.72 ? "IPHONE" : rDev < 0.92 ? "MACINTOSH" : "IPAD"
      }

      const rEnd = rand()
      let endReason = "NATURAL_END_OF_TRACK"
      let durMs = tr.avgMs
      if (rEnd > 0.88) {
        endReason = "TRACK_SKIPPED_FORWARDS"
        durMs = Math.round(14_000 + rand() * 38_000)
      } else if (rEnd > 0.82) {
        endReason = "PLAYBACK_MANUALLY_PAUSED"
        durMs = Math.round(tr.avgMs * (0.45 + rand() * 0.45))
      } else if (rEnd > 0.78) {
        endReason = "MANUALLY_SELECTED_PLAYBACK_OF_A_DIFF_ITEM"
        durMs = Math.round(tr.avgMs * (0.3 + rand() * 0.5))
      }

      const siri = device === "HOMEPOD" ? rand() < 0.74 : rand() < 0.08
      const spatial = year >= 2023 && rand() < 0.26
      const utcMs = Date.UTC(year, month - 1, dom, hour, Math.floor(rand() * 60), Math.floor(rand() * 60))

      plays.push({
        timestamp: utcMs,
        utcOffsetSeconds: 0,
        localYear: year,
        localMonth: month,
        localDate,
        localWeekday: dow,
        localHour: hour,
        durationMs: durMs,
        mediaDurationMs: tr.avgMs,
        songName: tr.song,
        artistName: tr.artist,
        artistMatched: true,
        albumName: tr.album,
        trackId: tr.trackId,
        endReason,
        device,
        siri,
        spatial,
        containerType: rand() < 0.52 ? "RADIO" : rand() < 0.78 ? "ALBUM" : "PLAYLIST",
        featureGroup: siri ? "siri" : rand() < 0.4 ? "search" : rand() < 0.72 ? "now_playing" : "library",
        shuffle: rand() < 0.36,
        repeat: rand() < 0.14,
        autoPlay: rand() < 0.54,
        offline: rand() < 0.04,
        storefront: "United States",
      })
    }

    if (year === 2026 && rand() < 0.45) {
      genreSessions.push({
        date: localDate.replace(/-/g, ""),
        durationMs: Math.round(1_200_000 + rand() * 3_600_000),
        genres: rand() < 0.5 ? ["R&B/Soul", "Pop", "Alternative"] : ["Pop", "Hip-Hop/Rap", "Electronic"],
      })
    }
  }

  // Deterministic Lyrics Obsession events
  const lyricSeeds: Array<{ tr: SampleCatalogTrack; count: number; peakDate: string }> = [
    { tr: SAMPLE_APPLE_MUSIC_CATALOG[0], count: 44, peakDate: "2026-08-19" },
    { tr: SAMPLE_APPLE_MUSIC_CATALOG[4], count: 29, peakDate: "2026-05-12" },
    { tr: SAMPLE_APPLE_MUSIC_CATALOG[7], count: 21, peakDate: "2025-11-28" },
    { tr: SAMPLE_APPLE_MUSIC_CATALOG[2], count: 15, peakDate: "2025-03-07" },
  ]
  for (const seed of lyricSeeds) {
    for (let i = 0; i < seed.count; i += 1) {
      const dateStr = i < Math.ceil(seed.count * 0.4) ? seed.peakDate : `2026-0${1 + (i % 9)}-${10 + (i % 18)}`
      lyrics.push({
        songName: seed.tr.song,
        artistName: seed.tr.artist,
        durationMs: 92_000,
        localDate: dateStr,
        localYear: Number(dateStr.slice(0, 4)),
        trackId: seed.tr.trackId,
      })
    }
  }

  const favorites: AppleMusicFavoriteItem[] = [
    { description: "SZA - Kill Bill", trackId: "1657869393", preference: "LIKE", date: "2023-02-14" },
    { description: "Billie Eilish - BIRDS OF A FEATHER", trackId: "1739659142", preference: "LIKE", date: "2024-06-03" },
    { description: "Kendrick Lamar - luther", trackId: "1781270323", preference: "LIKE", date: "2025-01-19" },
    { description: "Radiohead - Weird Fishes / Arpeggi", trackId: "1109715168", preference: "LIKE", date: "2021-11-08" },
  ]

  // Realistic US subscription history ($4.99 Student -> $9.99 Individual -> $10.99 price hike)
  const subscriptions: AppleMusicSubscriptionOrder[] = []
  subscriptions.push({
    date: "2021-01-01",
    year: 2021,
    eventName: "Subscribe",
    planType: "student",
    description: "Apple Music Student Membership",
    currency: "USD",
    price: 0,
  })
  for (let y = 2021; y <= 2026; y += 1) {
    for (let m = 1; m <= 12; m += 1) {
      if (y === 2021 && m <= 3) continue
      const isStudent = y === 2021 || (y === 2022 && m <= 6)
      const isHike = y > 2023 || (y === 2023 && m >= 10)
      const price = isStudent ? 4.99 : isHike ? 10.99 : 9.99
      subscriptions.push({
        date: `${y}-${String(m).padStart(2, "0")}-01`,
        year: y,
        eventName: "Renew",
        planType: isStudent ? "student" : "individual",
        description: isStudent ? "Apple Music Student" : "Apple Music Individual",
        currency: "USD",
        price,
      })
    }
  }

  return {
    plays,
    lyrics,
    genreSessions,
    favorites,
    subscriptions,
    firstSubscriptionDate: "2021-01-01",
    isSample: true,
    sampleArtworkMap: getSampleAppleMusicArtworkMap(),
    source: {
      format: "sample",
      fileCount: 5,
      playActivityRows: plays.length + lyrics.length,
      dailyTracksRows: Math.round(plays.length * 0.88),
      joinMatchedCount: plays.length,
      joinCatalogCount: plays.length,
      hasSubscriptionRoi: true,
      storefront: "United States",
      timezoneAssumed: false,
    },
  }
}

export function getSampleAppleMusicPreviewSnapshot() {
  const dataset = createSampleAppleMusicDataset()
  const analysis = analyzeAppleMusicDataset(dataset, "all")
  return { dataset, analysis, artworkMap: getSampleAppleMusicArtworkMap() }
}
