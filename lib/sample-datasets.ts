import { normalizeYoutubeHistory } from "@/lib/youtube-analysis"
import type { InMemoryYoutubeSession } from "@/lib/youtube-dataset-store"
import type { SpotifyDataset, SpotifyStream } from "@/lib/spotify-analysis"

const SAMPLE_YOUTUBE_CHANNELS: ReadonlyArray<{
  name: string
  weight: number
  videos: ReadonlyArray<{ id: string; title: string }>
}> = [
  {
    name: "Veritasium",
    weight: 22,
    videos: [
      { id: "pTn6Ewhb27k", title: "Why No One Has Measured The Speed Of Light" },
      { id: "vKA4w2O61Xo", title: "The Most Misunderstood Concept in Physics" },
      { id: "HeQX2HjkcNo", title: "Math's Fundamental Flaw" },
      { id: "094y1Z2wpJg", title: "The Simplest Math Problem No One Can Solve" },
    ],
  },
  {
    name: "Fireship",
    weight: 18,
    videos: [
      { id: "erEgovG9WBs", title: "100+ Web Development Things You Should Know" },
      { id: "Tn6-PIqc4UM", title: "React in 100 Seconds" },
      { id: "DHjqpvDnNGE", title: "JavaScript in 100 Seconds" },
      { id: "zQnBQ4tB3ZA", title: "TypeScript in 100 Seconds" },
    ],
  },
  {
    name: "Kurzgesagt – In a Nutshell",
    weight: 15,
    videos: [
      { id: "uD4izuDMUQA", title: "TIMELAPSE OF THE FUTURE: A Journey to the End of Time" },
      { id: "QqsLTNkzvaY", title: "What If You Detonated a Nuclear Bomb In The Marianas Trench?" },
      { id: "h6fcK_fRYaI", title: "The Egg - A Short Story" },
    ],
  },
  {
    name: "Marques Brownlee",
    weight: 13,
    videos: [
      { id: "ePdbL4565B4", title: "Apple Vision Pro Review: Tomorrow's Ideas... Today's Tech" },
      { id: "MevKTPN4ozw", title: "Smartphone Awards: Best Phones of the Year!" },
      { id: "ux6zXguiqxM", title: "The Truth About Flagship Cameras" },
    ],
  },
  {
    name: "Lofi Girl",
    weight: 11,
    videos: [
      { id: "jfKfPfyJRdk", title: "lofi hip hop radio 📚 beats to relax/study to" },
      { id: "4xDzrJKXOOY", title: "synthwave radio 🌌 beats to chill/game to" },
    ],
  },
  {
    name: "3Blue1Brown",
    weight: 8,
    videos: [
      { id: "aircAruvnKk", title: "But what is a neural network? | Deep learning chapter 1" },
      { id: "wjZofJX0v4M", title: "But what is a GPT? Visual intro to transformers" },
    ],
  },
  {
    name: "Linus Tech Tips",
    weight: 7,
    videos: [
      { id: "dQw4w9WgXcQ", title: "Building the Quietest Home Server Possible" },
      { id: "M7lc1UVf-VE", title: "Why OLED Monitors Changed Everything" },
    ],
  },
  {
    name: "NPR Music",
    weight: 6,
    videos: [
      { id: "QrR_gm6RqCo", title: "Mac Miller: NPR Music Tiny Desk Concert" },
      { id: "vJJ-5fH598k", title: "Fred again..: Tiny Desk Concert" },
    ],
  },
]

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createSampleYoutubeSession(): InMemoryYoutubeSession {
  const rand = mulberry32(20261203)
  const rawRecords: Record<string, unknown>[] = []
  const totalWeight = SAMPLE_YOUTUBE_CHANNELS.reduce((sum, ch) => sum + ch.weight, 0)

  const pickChannel = () => {
    let target = rand() * totalWeight
    for (const ch of SAMPLE_YOUTUBE_CHANNELS) {
      target -= ch.weight
      if (target <= 0) return ch
    }
    return SAMPLE_YOUTUBE_CHANNELS[0]
  }

  // Generate ~1,450 realistic events across Jan 2025 – Nov 2026 (weighted late-night + 2026)
  const startMs = Date.UTC(2025, 2, 10, 12, 0, 0)
  const endMs = Date.UTC(2026, 10, 30, 23, 30, 0)
  const dayMs = 86_400_000
  const totalDays = Math.floor((endMs - startMs) / dayMs)

  for (let dayOffset = 0; dayOffset <= totalDays; dayOffset += 1) {
    const dateBase = new Date(startMs + dayOffset * dayMs)
    const is2026 = dateBase.getUTCFullYear() === 2026
    // Keep a long continuous streak in summer/autumn 2026
    const inStreakWindow = dayOffset >= totalDays - 95 && dayOffset <= totalDays - 12
    const activeProb = inStreakWindow ? 1 : is2026 ? 0.78 : 0.52
    if (rand() > activeProb) continue

    const isPeakDay = dayOffset === totalDays - 42
    const countToday = isPeakDay ? 28 : Math.max(1, Math.floor(1 + rand() * (is2026 ? 5 : 3)))

    for (let i = 0; i < countToday; i += 1) {
      const ch = isPeakDay && i < 12 ? SAMPLE_YOUTUBE_CHANNELS[0] : pickChannel()
      // Skew repeat views heavily toward the #1 video of top channels
      const video = rand() < 0.52 ? ch.videos[0] : ch.videos[Math.floor(rand() * ch.videos.length)]

      // Night-owl distribution: ~44% between 22:00 and 02:59
      let hour: number
      const rHour = rand()
      if (rHour < 0.22) hour = 23
      else if (rHour < 0.36) hour = 0
      else if (rHour < 0.45) hour = 1
      else if (rHour < 0.55) hour = 22
      else if (rHour < 0.78) hour = 18 + Math.floor(rand() * 4)
      else hour = 9 + Math.floor(rand() * 9)

      const minute = Math.floor(rand() * 60)
      const ts = new Date(
        Date.UTC(
          dateBase.getUTCFullYear(),
          dateBase.getUTCMonth(),
          dateBase.getUTCDate(),
          hour,
          minute,
          Math.floor(rand() * 60),
        ),
      )

      rawRecords.push({
        header: ch.name === "Lofi Girl" && rand() < 0.3 ? "YouTube Music" : "YouTube",
        title: `Watched ${video.title}`,
        titleUrl: `https://www.youtube.com/watch?v=${video.id}`,
        subtitles: [{ name: ch.name }],
        time: ts.toISOString(),
      })
    }
  }

  // Sort newest first, matching Google Takeout convention
  rawRecords.sort((a, b) => String(b.time).localeCompare(String(a.time)))
  const dataset = normalizeYoutubeHistory(rawRecords)

  return {
    dataset,
    inputFormat: "youtube_json",
    locale: "en",
    isSample: true,
  }
}

const SAMPLE_SPOTIFY_TRACKS: ReadonlyArray<{
  artist: string
  track: string
  album: string
  uri: string
  avgMs: number
  weight: number
}> = [
  {
    artist: "Fred again..",
    track: "Delilah (pull me out of this)",
    album: "Actual Life 3",
    uri: "spotify:track:0f1G5SHFoFC9lO03gHCGVS",
    avgMs: 251_000,
    weight: 22,
  },
  {
    artist: "Tame Impala",
    track: "Let It Happen",
    album: "Currents",
    uri: "spotify:track:2X485T9Z5Ly0xyaghN73ed",
    avgMs: 467_000,
    weight: 18,
  },
  {
    artist: "Frank Ocean",
    track: "Nights",
    album: "Blonde",
    uri: "spotify:track:7eqoqGkKwgOaWNNHx90uEZ",
    avgMs: 307_000,
    weight: 16,
  },
  {
    artist: "Daft Punk",
    track: "Instant Crush",
    album: "Random Access Memories",
    uri: "spotify:track:2cGxRwrMyEAp8dEbuZaVv6",
    avgMs: 337_000,
    weight: 14,
  },
  {
    artist: "Radiohead",
    track: "Weird Fishes / Arpeggi",
    album: "In Rainbows",
    uri: "spotify:track:4wajJ1o7jWIg62YqpkHC7S",
    avgMs: 318_000,
    weight: 12,
  },
  {
    artist: "Khruangbin",
    track: "Time (You and I)",
    album: "Mordechai",
    uri: "spotify:track:4fMIe4htuvA8RoygYDFqO5",
    avgMs: 342_000,
    weight: 10,
  },
  {
    artist: "Billie Eilish",
    track: "BIRDS OF A FEATHER",
    album: "HIT ME HARD AND SOFT",
    uri: "spotify:track:6dOtVTDdiauQNBQEDOtlAB",
    avgMs: 210_000,
    weight: 8,
  },
]

export function createSampleSpotifyDataset(): SpotifyDataset {
  const rand = mulberry32(20261209)
  const totalWeight = SAMPLE_SPOTIFY_TRACKS.reduce((sum, item) => sum + item.weight, 0)
  const pickTrack = () => {
    let t = rand() * totalWeight
    for (const item of SAMPLE_SPOTIFY_TRACKS) {
      t -= item.weight
      if (t <= 0) return item
    }
    return SAMPLE_SPOTIFY_TRACKS[0]
  }

  const streams: SpotifyStream[] = []
  const startMs = Date.UTC(2025, 5, 1, 0, 0, 0)
  const endMs = Date.UTC(2026, 10, 30, 23, 0, 0)
  const dayMs = 86_400_000
  const totalDays = Math.floor((endMs - startMs) / dayMs)
  const platforms = ["iOS 18 (iPhone)", "OS X (MacBook)", "Web Player"]

  for (let d = 0; d <= totalDays; d += 1) {
    if (rand() > 0.82 && d < totalDays - 45) continue
    const base = new Date(startMs + d * dayMs)
    const count = 2 + Math.floor(rand() * 5)
    for (let i = 0; i < count; i += 1) {
      const item = pickTrack()
      const skipped = rand() < 0.17
      const msPlayed = skipped ? Math.floor(12_000 + rand() * 35_000) : Math.floor(item.avgMs * (0.85 + rand() * 0.15))
      const hour = rand() < 0.42 ? (21 + Math.floor(rand() * 4)) % 24 : 9 + Math.floor(rand() * 11)
      const ts = Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hour, Math.floor(rand() * 60))

      streams.push({
        timestamp: ts,
        msPlayed,
        track: item.track,
        artist: item.artist,
        album: item.album,
        trackUri: item.uri,
        platform: platforms[rand() < 0.62 ? 0 : rand() < 0.86 ? 1 : 2],
        reasonStart: rand() < 0.5 ? "trackdone" : "clickrow",
        reasonEnd: skipped ? "fwdbtn" : "trackdone",
        shuffle: rand() < 0.34,
        skipped,
        offline: rand() < 0.14,
        source: "extended",
      })
    }
  }

  streams.sort((left, right) => left.timestamp - right.timestamp)
  return {
    streams,
    source: {
      format: "extended",
      recognizedFiles: 1,
      ignoredFiles: 0,
      inputRecords: streams.length,
      retainedRecords: streams.length,
      extendedRecords: streams.length,
      standardRecords: 0,
      duplicateRecordsOmitted: 0,
      overlapRecordsOmitted: 0,
    },
    isSample: true,
  }
}
