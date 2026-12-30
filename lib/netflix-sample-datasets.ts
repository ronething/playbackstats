import {
  classifyNetflixDevice,
  parseNetflixTitle,
  refineSeriesClassification,
  type NetflixBillingRecord,
  type NetflixDataset,
  type NetflixMyListItem,
  type NetflixWatchEvent,
} from "./netflix-analysis.ts"

interface SampleShowSpec {
  show: string
  season: string
  episodes: string[]
  avgSec: number
}

const SAMPLE_SERIES: SampleShowSpec[] = [
  {
    show: "Severance: The Archive",
    season: "Season 1",
    episodes: [
      "Good News About Hell",
      "Half Loop",
      "In Perpetuity",
      "The You You Are",
      "The Grim Barbarity of Optics",
      "Hide and Seek",
      "Defiant Jazz",
      "What's for Dinner?",
      "The We We Are",
    ],
    avgSec: 3120,
  },
  {
    show: "Dark",
    season: "Season 1",
    episodes: [
      "Secrets",
      "Lies",
      "Past and Present",
      "Double Lives",
      "Truths",
      "Sic Mundus Creatus Est",
      "Crossroads",
      "As You Sow, So You Shall Reap",
      "Everything Is Now",
      "Alpha and Omega",
    ],
    avgSec: 3240,
  },
  {
    show: "Arcane",
    season: "Season 2",
    episodes: [
      "Heavy Is the Crown",
      "Watch It All Burn",
      "Finally Got the Name Right",
      "Paint the Town Blue",
      "Blisters and Bedrock",
      "The Message Hidden Within the Pattern",
      "Pretend Like It's the First Time",
      "Killing Is a Cycle",
      "The Dirt Under Your Nails",
    ],
    avgSec: 2580,
  },
  {
    show: "Beef",
    season: "Limited Series",
    episodes: [
      "The Birds Don't Sing, They Screech in Pain",
      "The Rapture of Being Alive",
      "I Am Inhabited by a Cry",
      "Just Not All at the Same Time",
      "Such Inward Secret Creatures",
      "We Draw a Magic Circle",
      "I Am a Cage",
      "The Drama of Original Choice",
      "The Great Fabricator",
      "Figures of Light",
    ],
    avgSec: 2220,
  },
  {
    show: "Stranger Things",
    season: "Season 4",
    episodes: [
      "Chapter One: The Hellfire Club",
      "Chapter Two: Vecna's Curse",
      "Chapter Three: The Monster and the Superhero",
      "Chapter Four: Dear Billy",
      "Chapter Five: The Nina Project",
      "Chapter Six: The Dive",
      "Chapter Seven: The Massacre at Hawkins Lab",
      "Chapter Eight: Papa",
      "Chapter Nine: The Piggyback",
    ],
    avgSec: 4560,
  },
  {
    show: "The Queen's Gambit",
    season: "Limited Series",
    episodes: [
      "Openings",
      "Exchanges",
      "Doubled Pawns",
      "Middle Game",
      "Fork",
      "Adjournment",
      "End Game",
    ],
    avgSec: 3480,
  },
  {
    show: "Mindhunter",
    season: "Season 1",
    episodes: [
      "Episode 1",
      "Episode 2",
      "Episode 3",
      "Episode 4",
      "Episode 5",
      "Episode 6",
      "Episode 7",
      "Episode 8",
    ],
    avgSec: 3300,
  },
]

const SAMPLE_MOVIES: Array<{ title: string; durationSec: number }> = [
  { title: "Glass Onion: A Knives Out Mystery", durationSec: 8340 },
  { title: "All Quiet on the Western Front", durationSec: 8820 },
  { title: "Society of the Snow", durationSec: 8640 },
  { title: "Spider-Man: Across the Spider-Verse", durationSec: 8400 },
  { title: "The Killer", durationSec: 7080 },
  { title: "Roma", durationSec: 8100 },
  { title: "Klaus", durationSec: 5820 },
  { title: "Marriage Story", durationSec: 8160 },
  { title: "Tick, Tick... Boom!", durationSec: 6900 },
  { title: "Nimona", durationSec: 6060 },
]

// Intentionally abandoned / DNF titles for demonstrating the DNF Radar
const SAMPLE_DNF: Array<{ title: string; durationSec: number; date: string }> = [
  { title: "1899: Season 1: The Ship", durationSec: 1140, date: "2026-04-12" },
  { title: "Rebel Moon — Part One: A Child of Fire", durationSec: 660, date: "2026-06-18" },
  { title: "The Electric State", durationSec: 540, date: "2026-07-22" },
  { title: "Kaleidoscope: Limited Series: Yellow", durationSec: 1500, date: "2026-05-03" },
  { title: "Red Notice", durationSec: 480, date: "2026-08-09" },
  { title: "Space Force: Season 1: The Launch", durationSec: 960, date: "2026-03-14" },
  { title: "Jupiter's Legacy: Season 1: By Dawn's Early Light", durationSec: 840, date: "2025-11-19" },
]

const SAMPLE_DEVICES = [
  "Apple TV 4K",
  "Apple TV 4K",
  "Apple TV 4K",
  "LG WebOS Smart TV",
  "LG WebOS Smart TV",
  "Chrome PC (Cadmium)",
  "iPhone 16 Pro",
  "iPad Pro",
  "Sony PS5",
] as const

const SAMPLE_HOURS = [21, 22, 22, 23, 21, 20, 23, 0, 19, 13, 22, 21, 1, 20, 22, 18] as const

function buildIsoDate(year: number, monthIndex0: number, day: number): {
  localDate: string
  localMonth: string
  localWeekday: number
  epochMs: number
} {
  const safeDay = Math.max(1, Math.min(28, day))
  const d = new Date(Date.UTC(year, monthIndex0, safeDay, 21, 0, 0))
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth() + 1
  const dd = d.getUTCDate()
  return {
    localDate: `${y}-${String(m).padStart(2, "0")}-${String(dd).padStart(2, "0")}`,
    localMonth: `${y}-${String(m).padStart(2, "0")}`,
    localWeekday: (d.getUTCDay() + 6) % 7,
    epochMs: d.getTime(),
  }
}

export function createSampleNetflixDataset(): NetflixDataset {
  const events: Array<NetflixWatchEvent & { _colonPrefix?: string | null }> = []
  let seed = 17
  const nextInt = (max: number) => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed % max
  }

  const pushEvent = (params: {
    title: string
    profileName: string
    year: number
    monthIdx: number
    day: number
    hour: number
    durationSeconds: number
    supplementalType?: string
    deviceRaw?: string
  }) => {
    const dt = buildIsoDate(params.year, params.monthIdx, params.day)
    const parsed = parseNetflixTitle(params.title)
    const deviceRaw = params.deviceRaw ?? SAMPLE_DEVICES[nextInt(SAMPLE_DEVICES.length)]
    const supp = params.supplementalType ?? ""
    events.push({
      title: params.title,
      showTitle: parsed.showTitle,
      seasonLabel: parsed.seasonLabel,
      episodeTitle: parsed.episodeTitle,
      isSeries: parsed.isSeries,
      profileName: params.profileName,
      localDate: dt.localDate,
      localYear: params.year,
      localMonth: dt.localMonth,
      localHour: params.hour,
      localWeekday: dt.localWeekday,
      startEpochMs: dt.epochMs + params.hour * 3600_000,
      durationSeconds: params.durationSeconds,
      hasDuration: true,
      hasTimeOfDay: true,
      supplementalType: supp,
      isSupplemental: supp.length > 0,
      deviceCategory: classifyNetflixDevice(deviceRaw),
      deviceRaw,
      country: "US (United States)",
      _colonPrefix: parsed.colonPrefix,
    })
  }

  // Generate 2024–2026 realistic binge arcs for primary profile "Alex"
  const bingeSchedule: Array<{
    specIdx: number
    year: number
    startMonth: number
    startDay: number
    epsPerDay: number
  }> = [
    { specIdx: 1, year: 2024, startMonth: 2, startDay: 8, epsPerDay: 3 },
    { specIdx: 5, year: 2024, startMonth: 6, startDay: 14, epsPerDay: 2 },
    { specIdx: 6, year: 2024, startMonth: 10, startDay: 4, epsPerDay: 2 },
    { specIdx: 4, year: 2025, startMonth: 1, startDay: 11, epsPerDay: 3 },
    { specIdx: 3, year: 2025, startMonth: 5, startDay: 17, epsPerDay: 4 },
    { specIdx: 0, year: 2025, startMonth: 9, startDay: 6, epsPerDay: 3 },
    { specIdx: 2, year: 2026, startMonth: 0, startDay: 16, epsPerDay: 4 },
    { specIdx: 1, year: 2026, startMonth: 3, startDay: 10, epsPerDay: 3 }, // Dark rewatch
    { specIdx: 4, year: 2026, startMonth: 7, startDay: 21, epsPerDay: 3 }, // Stranger Things rewatch
    { specIdx: 0, year: 2026, startMonth: 10, startDay: 14, epsPerDay: 5 }, // Marathon binge weekend!
    { specIdx: 3, year: 2026, startMonth: 11, startDay: 4, epsPerDay: 3 },
  ]

  for (const arc of bingeSchedule) {
    const spec = SAMPLE_SERIES[arc.specIdx]
    let dayOffset = 0
    for (let i = 0; i < spec.episodes.length; i += 1) {
      if (i > 0 && i % arc.epsPerDay === 0) dayOffset += 1
      const title = `${spec.show}: ${spec.season}: ${spec.episodes[i]}`
      const hour = SAMPLE_HOURS[(i + arc.startDay) % SAMPLE_HOURS.length]
      const jitter = (nextInt(9) - 4) * 60
      pushEvent({
        title,
        profileName: "Alex",
        year: arc.year,
        monthIdx: arc.startMonth,
        day: Math.min(28, arc.startDay + dayOffset),
        hour,
        durationSeconds: Math.max(1500, spec.avgSec + jitter),
      })
    }
  }

  // Create a 14-day steady watching streak in Oct 2026 + comfort rewatches
  for (let d = 1; d <= 14; d += 1) {
    const ep = SAMPLE_SERIES[2].episodes[d % SAMPLE_SERIES[2].episodes.length]
    pushEvent({
      title: `Arcane: Season 2: ${ep}`,
      profileName: "Alex",
      year: 2026,
      monthIdx: 9,
      day: d,
      hour: d % 3 === 0 ? 23 : 21,
      durationSeconds: 2520,
      deviceRaw: d % 4 === 0 ? "iPhone 16 Pro" : "Apple TV 4K",
    })
  }

  // Feature films across 2024–2026 (including comfort rewatches of Glass Onion & Klaus)
  for (let idx = 0; idx < SAMPLE_MOVIES.length; idx += 1) {
    const movie = SAMPLE_MOVIES[idx]
    pushEvent({
      title: movie.title,
      profileName: "Alex",
      year: 2024 + (idx % 3),
      monthIdx: (idx * 3 + 1) % 12,
      day: 5 + (idx * 2) % 20,
      hour: 20 + (idx % 3),
      durationSeconds: movie.durationSec,
      deviceRaw: idx % 2 === 0 ? "LG WebOS Smart TV" : "Apple TV 4K",
    })
  }
  // Rewatch favorites
  for (const year of [2025, 2026]) {
    pushEvent({
      title: "Glass Onion: A Knives Out Mystery",
      profileName: "Alex",
      year,
      monthIdx: 11,
      day: 19,
      hour: 21,
      durationSeconds: 8340,
      deviceRaw: "Apple TV 4K",
    })
    pushEvent({
      title: "Klaus",
      profileName: "Alex",
      year,
      monthIdx: 11,
      day: 22,
      hour: 20,
      durationSeconds: 5820,
      deviceRaw: "LG WebOS Smart TV",
    })
  }

  // Abandoned / DNF titles for Alex (all >= 30 days before Dec 2026)
  for (const dnf of SAMPLE_DNF) {
    const [y, m, d] = dnf.date.split("-").map(Number)
    pushEvent({
      title: dnf.title,
      profileName: "Alex",
      year: y,
      monthIdx: m - 1,
      day: d,
      hour: 22,
      durationSeconds: dnf.durationSec,
      deviceRaw: "Apple TV 4K",
    })
  }

  // Supplemental autoplay hooks & trailers (stripped automatically from watch hours!)
  const suppTypes = ["HOOK", "HOOK", "HOOK", "TRAILER", "TEASER_TRAILER", "RECAP", "PROMOTIONAL"] as const
  for (let i = 0; i < 68; i += 1) {
    const suppType = suppTypes[i % suppTypes.length]
    const baseMovie = SAMPLE_MOVIES[i % SAMPLE_MOVIES.length]
    pushEvent({
      title: `${baseMovie.title} (Trailer)`,
      profileName: "Alex",
      year: 2025 + (i % 2),
      monthIdx: i % 12,
      day: 2 + (i % 25),
      hour: 21 + (i % 2),
      durationSeconds: 45 + (i % 90),
      supplementalType: suppType,
      deviceRaw: "Apple TV 4K",
    })
  }

  // Secondary household profile "Maya" to showcase Multi-Profile Switcher!
  for (let i = 0; i < 7; i += 1) {
    pushEvent({
      title: `The Queen's Gambit: Limited Series: ${SAMPLE_SERIES[5].episodes[i]}`,
      profileName: "Maya",
      year: 2026,
      monthIdx: 8,
      day: 4 + Math.floor(i / 2),
      hour: 20,
      durationSeconds: 3480,
      deviceRaw: "iPad Pro",
    })
  }
  pushEvent({
    title: "Marriage Story",
    profileName: "Maya",
    year: 2026,
    monthIdx: 10,
    day: 9,
    hour: 21,
    durationSeconds: 8160,
    deviceRaw: "LG WebOS Smart TV",
  })

  refineSeriesClassification(events)

  // Realistic PAYMENT_AND_BILLING/BillingHistory.csv monthly invoices (2024–2026, Standard $15.49 -> $17.99)
  const billingRecords: NetflixBillingRecord[] = []
  for (const year of [2024, 2025, 2026]) {
    const price = year === 2026 ? 17.99 : 15.49
    for (let m = 1; m <= 12; m += 1) {
      const mm = String(m).padStart(2, "0")
      billingRecords.push({
        date: `${year}-${mm}-03`,
        year,
        month: `${year}-${mm}`,
        amount: price,
        currency: "USD",
      })
    }
  }

  // Realistic MyList.csv backlog (some watched, several sitting unwatched in the graveyard)
  const myListItems: NetflixMyListItem[] = [
    { profileName: "Alex", title: "Dark", addedDate: "2024-01-12" },
    { profileName: "Alex", title: "The Irishman", addedDate: "2023-08-19" },
    { profileName: "Alex", title: "Godless", addedDate: "2024-02-04" },
    { profileName: "Alex", title: "Three Body Problem", addedDate: "2024-04-28" },
    { profileName: "Alex", title: "Ripley", addedDate: "2024-07-11" },
    { profileName: "Alex", title: "The Diplomat", addedDate: "2025-03-15" },
    { profileName: "Alex", title: "Blue Eye Samurai", addedDate: "2025-09-22" },
  ]

  const supplementalRowCount = events.filter((ev) => ev.isSupplemental).length

  return {
    events,
    billingRecords,
    myListItems,
    profiles: ["Alex", "Maya"],
    source: {
      mode: "deep_gdpr",
      fileNames: [
        "CONTENT_INTERACTION/ViewingActivity.csv",
        "PAYMENT_AND_BILLING/BillingHistory.csv",
        "CONTENT_INTERACTION/MyList.csv",
      ],
      rawRowCount: events.length,
      skippedRowCount: 0,
      supplementalRowCount,
      hasExactDuration: true,
      hasTimeOfDay: true,
      hasDevices: true,
      hasBillingRoi: true,
      hasMyList: true,
      primaryCurrency: "USD",
    },
  }
}

/**
 * Generates an honest Track A (1-click 2-column NetflixViewingHistory.csv) sample
 * with NO duration, NO time-of-day, and NO device telemetry.
 */
export function createQuickSampleNetflixDataset(): NetflixDataset {
  const full = createSampleNetflixDataset()
  const quickEvents: NetflixWatchEvent[] = full.events
    .filter((ev) => !ev.isSupplemental && ev.profileName === "Alex")
    .map((ev) => ({
      ...ev,
      profileName: "My Profile",
      localHour: 0,
      durationSeconds: 0,
      hasDuration: false,
      hasTimeOfDay: false,
      supplementalType: "",
      isSupplemental: false,
      deviceCategory: "OTHER",
      deviceRaw: "",
      country: "",
    }))

  return {
    events: quickEvents,
    billingRecords: [],
    myListItems: [],
    profiles: ["My Profile"],
    source: {
      mode: "quick_csv",
      fileNames: ["NetflixViewingHistory.csv"],
      rawRowCount: quickEvents.length,
      skippedRowCount: 0,
      supplementalRowCount: 0,
      hasExactDuration: false,
      hasTimeOfDay: false,
      hasDevices: false,
      hasBillingRoi: false,
      hasMyList: false,
      primaryCurrency: "USD",
      dateFormatDetected: "MM/DD/YY",
    },
  }
}
