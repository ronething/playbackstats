import type { Locale } from "@/lib/i18n"
import type { RoastPreviewResult } from "@/lib/roast-schema"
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

const YOUTUBE_SAMPLE_ROASTS: Record<Locale, RoastPreviewResult> = {
  en: {
    badge: "Midnight Physics Procrastinator",
    teaserLines: [
      "Bingeing Veritasium and Fireship at 11 PM doesn't make it 'studying' when you haven't opened a code editor since Tuesday.",
      "An 84-day streak powered by speed-of-light paradoxes and 100-second tutorials proves your bedtime is purely decorative.",
    ],
    verdict: "PhD in late-night curiosity, zero resistance to rabbit holes.",
  },
  de: {
    badge: "Mitternachts-Physik-Prokrastinierer",
    teaserLines: [
      "Veritasium und Fireship um 23 Uhr zu suchten zählt nicht als Weiterbildung, wenn der Code-Editor seit Dienstag zu ist.",
      "84 Tage Serie aus Quanten-Paradoxen und 100-Sekunden-Clips beweisen, dass deine Schlafenszeit rein theoretisch ist.",
    ],
    verdict: "Doktortitel in Spätabend-Neugier, null Widerstand gegen Rabbit Holes.",
  },
  fr: {
    badge: "Procrastinateur Quantique de Minuit",
    teaserLines: [
      "Enchaîner Veritasium et Fireship à 23 h ne compte pas comme réviser quand votre éditeur de code dort depuis mardi.",
      "84 jours d’affilée entre paradoxes physiques et tutos de 100 secondes prouvent que votre heure de coucher est fictive.",
    ],
    verdict: "Doctorat en curiosité nocturne, aucune défense face à l’algorithme.",
  },
  es: {
    badge: "Procrastinador Cuántico Nocturno",
    teaserLines: [
      "Ver Veritasium y Fireship a las 11 PM no cuenta como estudiar si no abres el editor de código desde el martes.",
      "84 días seguidos entre paradojas físicas y tutoriales de 100 segundos confirman que tu horario de sueño es decorativo.",
    ],
    verdict: "Doctorado en curiosidad nocturna, cero resistencia al algoritmo.",
  },
  ja: {
    badge: "深夜の物理＆爆速解説ジャンキー",
    teaserLines: [
      "夜23時に Veritasium と Fireship を連続再生しても、火曜からエディタを開いていないなら勉強には入りません。",
      "物理パラドックスと100秒解説で積み上げた連続視聴記録が、就寝時間の概念崩壊を物語っています。",
    ],
    verdict: "深夜の知的好奇心モンスター・沼落ち耐性ゼロ。",
  },
}

const SPOTIFY_SAMPLE_ROAST: RoastPreviewResult = {
  badge: "Euphoric Sad-Banger Architect",
  teaserLines: [
    "Looping Fred again..'s “Delilah” into Tame Impala and Frank Ocean is the sonic equivalent of crying in a club bathroom with great lighting.",
    "At this late-night replay pace, you don't build playlists — you curate emotional support loops on a schedule.",
  ],
  verdict: "Main-character synth loops, elite melancholy, zero skips.",
}

export function getSampleRoastPreview(platform: "youtube" | "spotify", locale: Locale = "en"): RoastPreviewResult {
  if (platform === "spotify") return SPOTIFY_SAMPLE_ROAST
  return YOUTUBE_SAMPLE_ROASTS[locale] ?? YOUTUBE_SAMPLE_ROASTS.en
}
