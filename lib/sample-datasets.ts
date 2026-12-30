import type { Locale } from "./i18n.ts"
import type { RoastPreviewResult } from "./roast-schema.ts"
import { TIKTOK_SAMPLE_ROASTS } from "./tiktok-sample-datasets.ts"
import { normalizeYoutubeHistory } from "./youtube-analysis.ts"
import type { InMemoryYoutubeSession } from "./youtube-dataset-store.ts"
import type { SpotifyDataset, SpotifyStream } from "./spotify-analysis.ts"

const SAMPLE_YOUTUBE_CHANNELS: ReadonlyArray<{
  name: string
  channelId: string
  weight: number
  videos: ReadonlyArray<{ id: string; title: string }>
}> = [
  {
    name: "Veritasium",
    channelId: "UCHnyfMqiRRG1u-2MsSQLbXA",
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
    channelId: "UCsBjURrPoezykLs9EqgamOA",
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
    channelId: "UCsXVk37bltHxD1rDPwtNM8Q",
    weight: 15,
    videos: [
      { id: "uD4izuDMUQA", title: "TIMELAPSE OF THE FUTURE: A Journey to the End of Time" },
      { id: "QqsLTNkzvaY", title: "What If You Detonated a Nuclear Bomb In The Marianas Trench?" },
      { id: "h6fcK_fRYaI", title: "The Egg - A Short Story" },
    ],
  },
  {
    name: "Marques Brownlee",
    channelId: "UCBJycsmduvYEL83R_U4JriQ",
    weight: 13,
    videos: [
      { id: "ePdbL4565B4", title: "Apple Vision Pro Review: Tomorrow's Ideas... Today's Tech" },
      { id: "MevKTPN4ozw", title: "Smartphone Awards: Best Phones of the Year!" },
      { id: "ux6zXguiqxM", title: "The Truth About Flagship Cameras" },
    ],
  },
  {
    name: "Lofi Girl",
    channelId: "UCSJ4gkVC6NrvII8umztf0Ow",
    weight: 11,
    videos: [
      { id: "jfKfPfyJRdk", title: "lofi hip hop radio 📚 beats to relax/study to" },
      { id: "4xDzrJKXOOY", title: "synthwave radio 🌌 beats to chill/game to" },
    ],
  },
  {
    name: "3Blue1Brown",
    channelId: "UCYO_jab_esuFRV4b17AJtAw",
    weight: 8,
    videos: [
      { id: "aircAruvnKk", title: "But what is a neural network? | Deep learning chapter 1" },
      { id: "wjZofJX0v4M", title: "But what is a GPT? Visual intro to transformers" },
    ],
  },
  {
    name: "Linus Tech Tips",
    channelId: "UCXuqSBlHAE6Xw-yeJA0Tunw",
    weight: 7,
    videos: [
      { id: "dQw4w9WgXcQ", title: "Building the Quietest Home Server Possible" },
      { id: "M7lc1UVf-VE", title: "Why OLED Monitors Changed Everything" },
    ],
  },
  {
    name: "NPR Music",
    channelId: "UC4eYXhJI4-7wSWc8UNRwD4A",
    weight: 6,
    videos: [
      { id: "QrR_gm6RqCo", title: "Mac Miller: NPR Music Tiny Desk Concert" },
      { id: "vJJ-5fH598k", title: "Fred again..: Tiny Desk Concert" },
    ],
  },
  {
    name: "Wendover Productions",
    channelId: "UC9RM-iSvTu1uPJb8X5yp3EQ",
    weight: 5,
    videos: [{ id: "85scx16BBjs", title: "How Overnight Shipping Actually Works" }],
  },
  {
    name: "The PrimeTime",
    channelId: "UCUyeluBRhGPCW4rPe_UvBZQ",
    weight: 4.5,
    videos: [{ id: "t4TICayf0iQ", title: "Why Simple Code Scales Better" }],
  },
  {
    name: "Technology Connections",
    channelId: "UCy0tKL1T7wFoYcxCe0xjN6Q",
    weight: 4,
    videos: [{ id: "6jjJOSIO1CY", title: "The Clever Engineering Inside Everyday Appliances" }],
  },
  {
    name: "Stuff Made Here",
    channelId: "UCj1VqrHhDte54oLgPG4xpuQ",
    weight: 3.5,
    videos: [{ id: "09_2qA_SJkk", title: "Building a Robotic Basketball Hoop That Never Misses" }],
  },
  {
    name: "Every Frame a Painting",
    channelId: "UCjFqcJQXGZ6T6sxyFB-5i6A",
    weight: 3,
    videos: [{ id: "3FOzD4Sfgag", title: "How Visual Comedy Works in Cinema" }],
  },
  {
    name: "Simone Giertz",
    channelId: "UC3KEoMzNz8eYnwBC34RaKCQ",
    weight: 2.5,
    videos: [{ id: "cpB2ZMzXrss", title: "Designing Furniture Out of Unexpected Materials" }],
  },
  {
    name: "Lemmino",
    channelId: "UCRcgy6GzDeccI7dkbbBna3Q",
    weight: 2,
    videos: [{ id: "ViXSzU8UjbI", title: "The Unsolved Mystery of the Vanishing Cipher" }],
  },
  {
    name: "NileRed",
    channelId: "UCFhXFikryT4aFcLkLw2LBLA",
    weight: 1.8,
    videos: [{ id: "aF-ybs2EXYE", title: "Turning Plastic Gloves Into Grape Soda" }],
  },
  {
    name: "Mark Rober",
    channelId: "UCY1kMZp36IQSyNx_9h4mpCg",
    weight: 1.6,
    videos: [{ id: "xoxhDk-hwuo", title: "Glitterbomb Trap Catches Package Thief" }],
  },
  {
    name: "Vox",
    channelId: "UCLXo7UDZvByw2ixzpQCufnA",
    weight: 1.5,
    videos: [{ id: "yD3c_c7qV5k", title: "Why Cities Are Rethinking Their Streets" }],
  },
  {
    name: "Cleo Abram",
    channelId: "UC415bOPUcGSamy543abLmRA",
    weight: 1.4,
    videos: [{ id: "l-gQLqv9f4o", title: "Huge If True: Quantum Computing Explained" }],
  },
  {
    name: "CGP Grey",
    channelId: "UC2C_jShtL725hvbm1arSV9w",
    weight: 1.3,
    videos: [{ id: "iILFBGm_I9M", title: "Hexagons are the Bestagons" }],
  },
  {
    name: "SmarterEveryDay",
    channelId: "UC6107grRI4m0o2-emgoDnAA",
    weight: 1.2,
    videos: [{ id: "MFzDaBzBlL0", title: "The Backwards Brain Bicycle" }],
  },
  {
    name: "Numberphile",
    channelId: "UCoxcjq-8xIDTYp3uz647V5A",
    weight: 1.1,
    videos: [{ id: "w-I6XTVZXww", title: "ASTOUNDING: 1 + 2 + 3 + 4 + 5 + ... = -1/12" }],
  },
  {
    name: "Computerphile",
    channelId: "UC9-y-6csu5WGm29I7JiwpnA",
    weight: 1.0,
    videos: [{ id: "b4b8ktEV4Bg", title: "SHA: Secure Hashing Algorithm" }],
  },
  {
    name: "Tom Scott",
    channelId: "UCBa659QWEk1AI4Tg--mrJ2A",
    weight: 0.9,
    videos: [{ id: "1-vcErOPofQ", title: "The Problem with Time & Timezones" }],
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
        subtitles: [{ name: ch.name, url: `https://www.youtube.com/channel/${ch.channelId}` }],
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
    uri: "spotify:track:0Ftrkz2waaHcjKb4qYvLmz",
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
  {
    artist: "ODESZA",
    track: "The Last Goodbye",
    album: "The Last Goodbye",
    uri: "spotify:track:4XeIi1NfFB8ta9KDbdgfOa",
    avgMs: 358_000,
    weight: 7,
  },
  {
    artist: "Kaytranada",
    track: "10%",
    album: "BUBBA",
    uri: "spotify:track:41SwdQIX8Hy2u6fuEDgvWr",
    avgMs: 186_000,
    weight: 6,
  },
  {
    artist: "Bon Iver",
    track: "Holocene",
    album: "Bon Iver",
    uri: "spotify:track:35KiiILklye1JRRctaLUb4",
    avgMs: 336_000,
    weight: 5,
  },
  {
    artist: "Mitski",
    track: "My Love Mine All Mine",
    album: "The Land Is Inhospitable and So Are We",
    uri: "spotify:track:3vkCueOmm7xQDoJ17W1Pm3",
    avgMs: 138_000,
    weight: 4.5,
  },
  {
    artist: "LCD Soundsystem",
    track: "Dance Yrself Clean",
    album: "This Is Happening",
    uri: "spotify:track:2cmRpmO04TLaKPzmAzySYZ",
    avgMs: 536_000,
    weight: 4,
  },
  {
    artist: "Four Tet",
    track: "Two Thousand and Seventeen",
    album: "New Energy",
    uri: "spotify:track:2ZIaH69kaz55RM4Pjx6KXl",
    avgMs: 252_000,
    weight: 3.5,
  },
  {
    artist: "Japanese Breakfast",
    track: "Be Sweet",
    album: "Jubilee",
    uri: "spotify:track:0dpyzcT7RMNNSd2xKBf35I",
    avgMs: 195_000,
    weight: 3,
  },
  {
    artist: "Bicep",
    track: "Glue",
    album: "Bicep",
    uri: "spotify:track:2aJDlirz6v2a4HREki98cP",
    avgMs: 269_000,
    weight: 2.5,
  },
  {
    artist: "Beach House",
    track: "Space Song",
    album: "Depression Cherry",
    uri: "spotify:track:7H0ya83CMmgFcOhw0UB6ow",
    avgMs: 320_000,
    weight: 2,
  },
  {
    artist: "SZA",
    track: "Snooze",
    album: "SOS",
    uri: "spotify:track:4iZ4pt7kvcaH6Yo8UoZ4s2",
    avgMs: 201_000,
    weight: 1.9,
  },
  {
    artist: "Kendrick Lamar",
    track: "Money Trees",
    album: "good kid, m.A.A.d city",
    uri: "spotify:track:2HbKqm4o0w5wEeEFXm2sD4",
    avgMs: 386_000,
    weight: 1.8,
  },
  {
    artist: "The Weeknd",
    track: "Blinding Lights",
    album: "After Hours",
    uri: "spotify:track:0VjIjW4GlUZAMYd2vXMi3b",
    avgMs: 200_000,
    weight: 1.7,
  },
  {
    artist: "Lana Del Rey",
    track: "Video Games",
    album: "Born To Die",
    uri: "spotify:track:24jvD83UgpfgulZ7A2r7nL",
    avgMs: 282_000,
    weight: 1.6,
  },
  {
    artist: "Arctic Monkeys",
    track: "505",
    album: "Favourite Worst Nightmare",
    uri: "spotify:track:0BxE4FqsDD1Ot4YuBXwAPp",
    avgMs: 253_000,
    weight: 1.5,
  },
  {
    artist: "YOASOBI",
    track: "Idol",
    album: "THE BOOK 3",
    uri: "spotify:track:7ovUcF5uHTBRzUpB6ZOmvt",
    avgMs: 213_000,
    weight: 1.4,
  },
  {
    artist: "Nujabes",
    track: "Aruarian Dance",
    album: "Samurai Champloo Music Record",
    uri: "spotify:track:5s7f28lY2u8r3F8b2g5b6j",
    avgMs: 250_000,
    weight: 1.3,
  },
  {
    artist: "Jamie xx",
    track: "Loud Places",
    album: "In Colour",
    uri: "spotify:track:1a3nJ44w9vR0A2A4sT7G8H",
    avgMs: 283_000,
    weight: 1.2,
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

const SPOTIFY_SAMPLE_ROASTS: Record<Locale, RoastPreviewResult> = {
  en: {
    badge: "Euphoric Sad-Banger Architect",
    teaserLines: [
      "Looping Fred again..'s “Delilah” into Tame Impala and Frank Ocean is the sonic equivalent of crying in a club bathroom with great lighting.",
      "At this late-night replay pace, you don't build playlists — you curate emotional support loops on a schedule.",
    ],
    verdict: "Main-character synth loops, elite melancholy, zero skips.",
  },
  de: {
    badge: "Euphorischer Melancholie-Architekt",
    teaserLines: [
      "Fred again..s „Delilah“ direkt in Tame Impala und Frank Ocean zu loopen ist das musikalische Äquivalent zu Tränen im perfekt beleuchteten Club-Bad.",
      "Bei diesem Spätabend-Replay-Tempo baust du keine Playlists – du pflegst emotionale Endlosschleifen nach Dienstplan.",
    ],
    verdict: "Main-Character-Synths, erstklassige Melancholie, null Skips.",
  },
  fr: {
    badge: "Architecte de la Mélancolie Euphorique",
    teaserLines: [
      "Enchaîner « Delilah » de Fred again.. avec Tame Impala et Frank Ocean, c’est l’équivalent sonore de pleurer dans un club avec une lumière sublime.",
      "À ce rythme d’écoute nocturne, vous ne créez pas des playlists : vous programmez des boucles de soutien émotionnel.",
    ],
    verdict: "Synthés de personnage principal, mélancolie d’élite, zéro skip.",
  },
  es: {
    badge: "Arquitecto del Bajón Eufórico",
    teaserLines: [
      "Encadenar «Delilah» de Fred again.. con Tame Impala y Frank Ocean es el equivalente sonoro de llorar en una discoteca con iluminación de cine.",
      "A este ritmo nocturno de repeticiones no haces playlists: mantienes bucles de apoyo emocional con horario fijo.",
    ],
    verdict: "Sintetizadores de protagonista, melancolía premium y cero saltos.",
  },
  ja: {
    badge: "深夜のエモ多幸感ループ職人",
    teaserLines: [
      "Fred again.. の「Delilah」から Tame Impala、Frank Ocean へ繋ぐ流れは、照明が完璧なクラブの隅で静かに泣いている音そのものです。",
      "この深夜のリピート速度、もはやプレイリスト作成ではなくメンタル維持用ループの定期運用です。",
    ],
    verdict: "主人公感あふれるシンセと上質なメランコリー、スキップ率ゼロ。",
  },
}

const SAMPLE_YOUTUBE_MUSIC_ARTISTS: ReadonlyArray<{
  rawChannel: string
  weight: number
  tracks: ReadonlyArray<{ id: string; title: string }>
}> = [
  {
    rawChannel: "YOASOBI - Topic",
    weight: 22,
    tracks: [
      { id: "ZRtdQ81jPUQ", title: "Idol (アイドル)" },
      { id: "x8VYWazR5mE", title: "Racing into the Night (夜に駆ける)" },
      { id: "dy90tA3TT1c", title: "Kaibutsu (怪物)" },
    ],
  },
  {
    rawChannel: "Fred again.. - Topic",
    weight: 18,
    tracks: [
      { id: "k2C5TjS2sh4", title: "Delilah (pull me out of this)" },
      { id: "vJJ-5fH598k", title: "Marea (we’ve lost dancing)" },
      { id: "1zRzl1d5vNU", title: "ten" },
    ],
  },
  {
    rawChannel: "Khruangbin - Topic",
    weight: 15,
    tracks: [
      { id: "q4xKvHANqjk", title: "Time (You and I)" },
      { id: "7jgnv0xCv-k", title: "People Everywhere (Still Alive)" },
      { id: "vWLJeqLPfSU", title: "White Gloves" },
    ],
  },
  {
    rawChannel: "Fujii Kaze - Topic",
    weight: 14,
    tracks: [
      { id: "3zh9Wb1KuW8", title: "Shinunoga E-Wa" },
      { id: "TcLLpZBWsck", title: "Kirari" },
      { id: "nwUuF8wS1G8", title: "Matsuri" },
    ],
  },
  {
    rawChannel: "Tame Impala - Topic",
    weight: 12,
    tracks: [
      { id: "sBzrzS1Ag_g", title: "The Less I Know The Better" },
      { id: "pFptt7Cargc", title: "Let It Happen" },
      { id: "2g5Hz17C4is", title: "Borderline" },
    ],
  },
  {
    rawChannel: "Frank Ocean - Topic",
    weight: 10,
    tracks: [
      { id: "uzS3WG6__G4", title: "Nights" },
      { id: "diIFhc_Kzng", title: "Pink + White" },
      { id: "6JHu3b-pbh8", title: "Self Control" },
    ],
  },
  {
    rawChannel: "SZA - Topic",
    weight: 9,
    tracks: [
      { id: "MSRcC626prw", title: "Kill Bill" },
      { id: "0Exxu8lsGYE", title: "Good Days" },
    ],
  },
  {
    rawChannel: "Nujabes - Topic",
    weight: 7,
    tracks: [
      { id: "g9hwjQBQFIo", title: "Aruarian Dance" },
      { id: "P5-2-jD-42Q", title: "Feather" },
    ],
  },
  {
    rawChannel: "Radiohead - Topic",
    weight: 6,
    tracks: [
      { id: "GoLJJRIWCLU", title: "Weird Fishes / Arpeggi" },
      { id: "n5h0qHwNrHk", title: "Reckoner" },
    ],
  },
  {
    rawChannel: "Daft Punk - Topic",
    weight: 5,
    tracks: [
      { id: "a5uQMwRMHcs", title: "Instant Crush" },
      { id: "FGBhQbmPwH8", title: "One More Time" },
    ],
  },
  {
    rawChannel: "Lofi Girl",
    weight: 5,
    tracks: [{ id: "jfKfPfyJRdk", title: "lofi hip hop radio - beats to relax/study to" }],
  },
  {
    rawChannel: "Kendrick Lamar - Topic",
    weight: 4.5,
    tracks: [{ id: "tvTRZJ-4EyI", title: "HUMBLE." }],
  },
  {
    rawChannel: "Billie Eilish - Topic",
    weight: 4,
    tracks: [{ id: "V9PVRfjEBTI", title: "BIRDS OF A FEATHER" }],
  },
  {
    rawChannel: "宇多田ヒカル - Topic",
    weight: 3.5,
    tracks: [{ id: "o1sUaVJUeB0", title: "First Love" }],
  },
]

export function createSampleYoutubeMusicSession(): InMemoryYoutubeSession {
  const rand = mulberry32(20261217)
  const rawRecords: Record<string, unknown>[] = []
  const totalWeight = SAMPLE_YOUTUBE_MUSIC_ARTISTS.reduce((sum, item) => sum + item.weight, 0)

  const pickArtist = () => {
    let target = rand() * totalWeight
    for (const item of SAMPLE_YOUTUBE_MUSIC_ARTISTS) {
      target -= item.weight
      if (target <= 0) return item
    }
    return SAMPLE_YOUTUBE_MUSIC_ARTISTS[0]
  }

  // Generate ~2,100 realistic YouTube Music plays across 2024–2026
  const startMs = Date.UTC(2024, 3, 1, 10, 0, 0)
  const endMs = Date.UTC(2026, 11, 14, 23, 45, 0)
  const dayMs = 86_400_000
  const totalDays = Math.floor((endMs - startMs) / dayMs)

  for (let dayOffset = 0; dayOffset <= totalDays; dayOffset += 1) {
    const dateBase = new Date(startMs + dayOffset * dayMs)
    const year = dateBase.getUTCFullYear()
    const inStreakWindow = dayOffset >= totalDays - 54 && dayOffset <= totalDays - 4
    const activeProb = inStreakWindow ? 1 : year === 2026 ? 0.72 : year === 2025 ? 0.56 : 0.36
    if (rand() > activeProb) continue

    const isPeakDay = dayOffset === totalDays - 28
    const countToday = isPeakDay ? 34 : Math.max(1, Math.floor(1 + rand() * (year === 2026 ? 5 : 4)))

    for (let i = 0; i < countToday; i += 1) {
      const artist = isPeakDay && i < 14 ? SAMPLE_YOUTUBE_MUSIC_ARTISTS[0] : pickArtist()
      const track = rand() < 0.54 ? artist.tracks[0] : artist.tracks[Math.floor(rand() * artist.tracks.length)]

      let hour: number
      const rHour = rand()
      if (rHour < 0.24) hour = 23
      else if (rHour < 0.36) hour = 0
      else if (rHour < 0.44) hour = 22
      else if (rHour < 0.58) hour = 8 + Math.floor(rand() * 2)
      else if (rHour < 0.82) hour = 17 + Math.floor(rand() * 5)
      else hour = 10 + Math.floor(rand() * 7)

      const ts = new Date(
        Date.UTC(
          dateBase.getUTCFullYear(),
          dateBase.getUTCMonth(),
          dateBase.getUTCDate(),
          hour,
          Math.floor(rand() * 60),
          Math.floor(rand() * 60),
        ),
      )

      rawRecords.push({
        header: "YouTube Music",
        title: `Watched ${track.title}`,
        titleUrl: `https://music.youtube.com/watch?v=${track.id}`,
        subtitles: [{ name: artist.rawChannel }],
        time: ts.toISOString(),
        products: ["YouTube"],
      })
    }
  }

  rawRecords.sort((a, b) => String(b.time).localeCompare(String(a.time)))
  const dataset = normalizeYoutubeHistory(rawRecords)

  return {
    dataset,
    inputFormat: "youtube_json",
    locale: "en",
    isSample: true,
  }
}

const YOUTUBE_MUSIC_SAMPLE_ROASTS: Record<Locale, RoastPreviewResult> = {
  en: {
    badge: "Midnight Replay Loyalist",
    teaserLines: [
      "Looping YOASOBI into Fred again.. at 11 PM proves you don't build playlists — you move into four tracks and refuse to check out.",
      "Your YouTube Music streak outlasted half your hobbies, and your peak hour says sleep is purely optional when the bass drops.",
    ],
    verdict: "Zero skips, maximum midnight obsession, certified repeat loyalist.",
  },
  de: {
    badge: "Mitternachts-Repeat-Loyalist",
    teaserLines: [
      "YOASOBI direkt in Fred again.. um 23 Uhr zu loopen zeigt: Du baust keine Playlists, du ziehst dauerhaft in vier Songs ein.",
      "Deine YouTube-Music-Serie hat länger gehalten als die meisten Vorsätze – und deine Spitzenstunde macht Schlaf zur Nebensache.",
    ],
    verdict: "Null Skips, maximale Mitternachts-Obsession, zertifizierter Loop-Fan.",
  },
  fr: {
    badge: "Fidèle des Boucles de Minuit",
    teaserLines: [
      "Enchaîner YOASOBI et Fred again.. à 23 h prouve que vous ne créez pas de playlists : vous emménagez dans quatre morceaux.",
      "Votre série YouTube Music a survécu à toutes vos résolutions et votre heure de pointe prouve que le sommeil passe après le refrain.",
    ],
    verdict: "Obsession nocturne assumée, fidélité absolue, zéro répit pour le bouton replay.",
  },
  es: {
    badge: "Fiel del Bucle de Medianoche",
    teaserLines: [
      "Encadenar a YOASOBI con Fred again.. a las 11 PM demuestra que no armas playlists: te mudas a cuatro canciones y no sales.",
      "Tu racha en YouTube Music duró más que la mayoría de tus propósitos y tu hora pico confirma que dormir es opcional.",
    ],
    verdict: "Obsesión nocturna pura, fidelidad de repetición y cero descanso al replay.",
  },
  ja: {
    badge: "深夜リピート固定ループ職人",
    teaserLines: [
      "夜23時に YOASOBI から Fred again.. へ繋ぐ再生履歴は、もはやプレイリストではなくお気に入り4曲への永住宣言です。",
      "YouTube Music の連続再生記録は三日坊主を軽く超えており、ピーク時間帯が就寝予定の崩壊を物語っています。",
    ],
    verdict: "深夜の高揚感と中毒ループ、リピート常習犯の極み。",
  },
}

const APPLE_MUSIC_SAMPLE_ROASTS: Record<Locale, RoastPreviewResult> = {
  en: {
    badge: "HomePod Album Purist",
    teaserLines: [
      "Asking Siri to play SZA on HomePod with a 78% natural completion rate proves your smart speaker knows your comfort zone better than your friends do.",
      "Your cost-per-hour dropped to pennies in peak years — then spiked in 2024 when you basically tipped Apple to keep your library warm.",
    ],
    verdict: "Zero sync errors, full-album loyalty, certified Siri radio resident.",
  },
  de: {
    badge: "HomePod-Alben-Purist",
    teaserLines: [
      "Siri auf dem HomePod nach SZA zu fragen und 78 % bis zur letzten Sekunde durchzuhören beweist: Dein Lautsprecher kennt deine Komfortzone besser als jeder Freund.",
      "In deinen Spitzenjahren zahltest du Centbeträge pro Stunde – nur 2024 hast du Apple quasi fürs Warmhalten deiner Mediathek bezahlt.",
    ],
    verdict: "Keine Sync-Fehler, volle Album-Treue, zertifizierter Siri-Stammgast.",
  },
  fr: {
    badge: "Puriste Album sur HomePod",
    teaserLines: [
      "Demander SZA à Siri sur HomePod avec 78 % d'écoute jusqu'à la dernière seconde prouve que votre enceinte connaît vos habitudes mieux que vos amis.",
      "Votre coût par heure a fondu lors de vos années records, avant de flamber en 2024 comme un pourboire géant offert à Apple.",
    ],
    verdict: "Zéro erreur de synchro, fidélité album absolue, abonné Siri certifié.",
  },
  es: {
    badge: "Purista de Álbumes en HomePod",
    teaserLines: [
      "Pedirle SZA a Siri en HomePod con un 78 % de reproducción completa demuestra que tu altavoz conoce tu zona de confort mejor que tus amigos.",
      "Tu coste por hora bajó a céntimos en tus años pico, pero en 2024 básicamente le diste propina a Apple por guardar tu biblioteca.",
    ],
    verdict: "Cero fallos de sincronización, lealtad de álbum y rutina Siri certificada.",
  },
  ja: {
    badge: "HomePod フル尺聴き込み職人",
    teaserLines: [
      "HomePod の Siri 経由で SZA を流し、78% を最後まで聴き切る履歴は、もはやスピーカーの方が友人よりあなたの好みを熟知している証拠です。",
      "絶頂期は1時間あたり数円の神コスパなのに、2024年だけ聴取時間が落ちて実質 Apple への寄付状態になっていました。",
    ],
    verdict: "同期エラーゼロ、アルバム完走主義、Siri 常連リスナー認定。",
  },
}

const NETFLIX_SAMPLE_ROASTS: Record<Locale, RoastPreviewResult> = {
  en: {
    badge: "Midnight Cliffhanger Hostage",
    teaserLines: [
      "Rewatching Dark and stacking 5 episodes of Severance in one night proves your 'just one episode before bed' promise is pure fiction.",
      "You also bailed on 7 movies and pilots inside 15 minutes — ruthless standards for someone who still keeps 6 unwatched epics rotting in My List.",
    ],
    verdict: "Zero sleep hygiene, elite thriller loyalty, ruthless pilot executioner.",
  },
  de: {
    badge: "Mitternachts-Cliffhanger-Geisel",
    teaserLines: [
      "Dark erneut durchzubingen und 5 Folgen am Stück zu schauen beweist: Dein „nur noch eine Folge“-Versprechen ist reine Fiktion.",
      "Gleichzeitig hast du 7 Filme und Serien unter 15 Minuten abgebrochen – gnadenlose Ansprüche bei voller Merkliste.",
    ],
    verdict: "Kein Schlafrhythmus, erstklassiger Seriengeschmack, eiskalter Pilot-Kritiker.",
  },
  fr: {
    badge: "Otage des Cliffhangers Nocturnes",
    teaserLines: [
      "Enchaîner 5 épisodes de suite passé 22h prouve que votre « juste un dernier épisode » n’a jamais trompé personne.",
      "Et abandonner 7 films ou pilotes avant 15 minutes pendant que Ma Liste prend la poussière : un niveau d’exigence implacable.",
    ],
    verdict: "Sommeil négociable, fidélité prestige, juge impitoyable des pilotes.",
  },
  es: {
    badge: "Rehén de los Cliffhangers Nocturnos",
    teaserLines: [
      "Encadenar 5 episodios seguidos de madrugada demuestra que tu promesa de «solo uno más y a dormir» es pura ficción.",
      "Además abandonaste 7 películas y pilotos antes de 15 minutos mientras Mi Lista acumula polvo.",
    ],
    verdict: "Cero sueño, lealtad absoluta a los maratones, verdugo de pilotos.",
  },
  ja: {
    badge: "深夜クリフハンガーの虜",
    teaserLines: [
      "深夜に5話連続で一気見している履歴を見る限り、「あと1話だけ見て寝る」という宣言は完全にフィクションです。",
      "一方で15分未満の途中離脱も7本。マイリストを肥やしながら第1話の審査だけは容赦ありません。",
    ],
    verdict: "睡眠時間は飾り、名作ループ常連、冷徹な1話切り審査員。",
  },
}

export function getSampleRoastPreview(
  platform: "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix",
  locale: Locale = "en",
): RoastPreviewResult {
  if (platform === "spotify") return SPOTIFY_SAMPLE_ROASTS[locale] ?? SPOTIFY_SAMPLE_ROASTS.en
  if (platform === "apple-music") {
    return APPLE_MUSIC_SAMPLE_ROASTS[locale] ?? APPLE_MUSIC_SAMPLE_ROASTS.en
  }
  if (platform === "netflix") {
    return NETFLIX_SAMPLE_ROASTS[locale] ?? NETFLIX_SAMPLE_ROASTS.en
  }
  if (platform === "youtube-music") {
    return YOUTUBE_MUSIC_SAMPLE_ROASTS[locale] ?? YOUTUBE_MUSIC_SAMPLE_ROASTS.en
  }
  if (platform === "tiktok") {
    return TIKTOK_SAMPLE_ROASTS[locale] ?? TIKTOK_SAMPLE_ROASTS.en
  }
  return YOUTUBE_SAMPLE_ROASTS[locale] ?? YOUTUBE_SAMPLE_ROASTS.en
}
