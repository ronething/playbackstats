import type { D1DatabaseLike } from "./cloudflare-env.ts"
import { sha256Hex } from "./plus-token.ts"
import {
  META_AVATAR_CACHE_TTL_SECONDS,
  SHARE_TTL_SECONDS,
  orbitSnapshotPayloadSchema,
  type BenchmarkRequest,
  type GlobalPercentileBadge,
  type OrbitSnapshotPayload,
  type ViralPlatform,
} from "./viral-schema.ts"

export interface StoredShareSnapshot {
  slug: string
  kind: "orbit"
  platform: ViralPlatform
  payload: OrbitSnapshotPayload
  viewCount: number
  createdAt: number
  expiresAt: number
}

export interface CachedMetaAvatar {
  avatarUrl?: string
  handle?: string
  updatedAt: number
}

interface DevStoreState {
  snapshots: Record<
    string,
    {
      slug: string
      kind: "orbit"
      platform: ViralPlatform
      payloadJson: string
      deleteTokenHash: string
      viewCount: number
      expiresAt: number
      createdAt: number
    }
  >
  buckets: Record<string, number>
  avatars: Record<string, CachedMetaAvatar>
}

const ensuredDbs = new WeakSet<D1DatabaseLike>()
const ensuringDbs = new WeakMap<D1DatabaseLike, Promise<void>>()
const DEV_STORE_GLOBAL_KEY = "__playbackstatsViralDevStore"
const DEV_STORE_FILE_REL = ".next/cache/playbackstats-viral-dev.json"

function createEmptyDevStore(): DevStoreState {
  return { snapshots: {}, buckets: {}, avatars: {} }
}

async function loadDevStore(): Promise<DevStoreState> {
  const g = globalThis as Record<string, unknown>
  if (g[DEV_STORE_GLOBAL_KEY]) {
    return g[DEV_STORE_GLOBAL_KEY] as DevStoreState
  }

  let loaded = createEmptyDevStore()
  try {
    const fs = await import("node:fs")
    const path = await import("node:path")
    const fullPath = path.join(process.cwd(), DEV_STORE_FILE_REL)
    if (fs.existsSync(fullPath)) {
      const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8")) as Partial<DevStoreState>
      loaded = {
        snapshots: parsed.snapshots ?? {},
        buckets: parsed.buckets ?? {},
        avatars: parsed.avatars ?? {},
      }
    }
  } catch {
    // Running outside Node fs (e.g. edge test): stay in-memory.
  }

  g[DEV_STORE_GLOBAL_KEY] = loaded
  return loaded
}

async function saveDevStore(state: DevStoreState): Promise<void> {
  try {
    const fs = await import("node:fs")
    const path = await import("node:path")
    const fullPath = path.join(process.cwd(), DEV_STORE_FILE_REL)
    fs.mkdirSync(path.dirname(fullPath), { recursive: true })
    fs.writeFileSync(fullPath, JSON.stringify(state))
  } catch {
    // Best-effort local persistence during `next dev`.
  }
}

export async function ensureViralTables(db: D1DatabaseLike | null): Promise<void> {
  if (!db || ensuredDbs.has(db)) return

  const inflight = ensuringDbs.get(db)
  if (inflight) return inflight

  const run = (async () => {
    const statements = [
      `CREATE TABLE IF NOT EXISTS shared_snapshots (
        slug TEXT PRIMARY KEY,
        kind TEXT NOT NULL DEFAULT 'orbit',
        platform TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        delete_token_hash TEXT NOT NULL,
        view_count INTEGER NOT NULL DEFAULT 0,
        expires_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_shared_snapshots_expires ON shared_snapshots (expires_at)`,
      `CREATE TABLE IF NOT EXISTS percentile_buckets (
        metric_key TEXT NOT NULL,
        bucket INTEGER NOT NULL,
        sample_count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (metric_key, bucket)
      )`,
      `CREATE TABLE IF NOT EXISTS meta_avatar_cache (
        cache_key TEXT PRIMARY KEY,
        avatar_url TEXT,
        handle TEXT,
        updated_at INTEGER NOT NULL
      )`,
    ]

    for (const sql of statements) {
      await db.prepare(sql).run()
    }
    ensuredDbs.add(db)
  })().finally(() => {
    ensuringDbs.delete(db)
  })

  ensuringDbs.set(db, run)
  return run
}

function randomBase36(length: number): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  let out = ""
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length]
  }
  return out
}

export async function createSharedSnapshot(
  db: D1DatabaseLike | null,
  payload: OrbitSnapshotPayload,
): Promise<{ slug: string; deleteToken: string; expiresAt: number }> {
  const now = Math.floor(Date.now() / 1000)
  const expiresAt = now + SHARE_TTL_SECONDS
  const slug = randomBase36(8)
  const deleteToken = randomBase36(24)
  const deleteTokenHash = await sha256Hex(`share-del:${slug}:${deleteToken}`)
  const payloadJson = JSON.stringify(payload)

  if (db) {
    await ensureViralTables(db)
    await db
      .prepare(
        `INSERT INTO shared_snapshots (
          slug, kind, platform, payload_json, delete_token_hash, view_count, expires_at, created_at
        ) VALUES (?, 'orbit', ?, ?, ?, 0, ?, ?)`,
      )
      .bind(slug, payload.platform, payloadJson, deleteTokenHash, expiresAt, now)
      .run()
    return { slug, deleteToken, expiresAt }
  }

  const store = await loadDevStore()
  store.snapshots[slug] = {
    slug,
    kind: "orbit",
    platform: payload.platform,
    payloadJson,
    deleteTokenHash,
    viewCount: 0,
    expiresAt,
    createdAt: now,
  }
  await saveDevStore(store)
  return { slug, deleteToken, expiresAt }
}

export async function getSharedSnapshot(
  db: D1DatabaseLike | null,
  slug: string,
  options?: { incrementView?: boolean },
): Promise<StoredShareSnapshot | null> {
  const now = Math.floor(Date.now() / 1000)

  if (db) {
    await ensureViralTables(db)
    const row = await db
      .prepare(
        `SELECT slug, kind, platform, payload_json, view_count, created_at, expires_at
         FROM shared_snapshots
         WHERE slug = ? AND expires_at > ?`,
      )
      .bind(slug, now)
      .first<{
        slug: string
        kind: string
        platform: ViralPlatform
        payload_json: string
        view_count: number
        created_at: number
        expires_at: number
      }>()

    if (!row) return null
    const parsed = orbitSnapshotPayloadSchema.safeParse(JSON.parse(row.payload_json))
    if (!parsed.success) return null

    let viewCount = Number(row.view_count || 0)
    if (options?.incrementView) {
      viewCount += 1
      await db
        .prepare(`UPDATE shared_snapshots SET view_count = view_count + 1 WHERE slug = ?`)
        .bind(slug)
        .run()
    }

    return {
      slug: row.slug,
      kind: "orbit",
      platform: row.platform,
      payload: parsed.data,
      viewCount,
      createdAt: Number(row.created_at),
      expiresAt: Number(row.expires_at),
    }
  }

  const store = await loadDevStore()
  const row = store.snapshots[slug]
  if (!row || row.expiresAt <= now) return null
  const parsed = orbitSnapshotPayloadSchema.safeParse(JSON.parse(row.payloadJson))
  if (!parsed.success) return null

  if (options?.incrementView) {
    row.viewCount += 1
    await saveDevStore(store)
  }

  return {
    slug: row.slug,
    kind: "orbit",
    platform: row.platform,
    payload: parsed.data,
    viewCount: row.viewCount,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
  }
}

export async function deleteSharedSnapshot(
  db: D1DatabaseLike | null,
  slug: string,
  deleteToken: string,
): Promise<boolean> {
  if (!deleteToken.trim()) return false
  const expectedHash = await sha256Hex(`share-del:${slug}:${deleteToken.trim()}`)

  if (db) {
    await ensureViralTables(db)
    const result = await db
      .prepare(`DELETE FROM shared_snapshots WHERE slug = ? AND delete_token_hash = ?`)
      .bind(slug, expectedHash)
      .run()
    return Boolean(result.meta?.changes && result.meta.changes > 0)
  }

  const store = await loadDevStore()
  const row = store.snapshots[slug]
  if (!row || row.deleteTokenHash !== expectedHash) return false
  delete store.snapshots[slug]
  await saveDevStore(store)
  return true
}

export async function getCachedMetaAvatars(
  db: D1DatabaseLike | null,
  cacheKeys: string[],
): Promise<Record<string, CachedMetaAvatar>> {
  const result: Record<string, CachedMetaAvatar> = {}
  if (cacheKeys.length === 0) return result
  const cutoff = Math.floor(Date.now() / 1000) - META_AVATAR_CACHE_TTL_SECONDS

  if (db) {
    await ensureViralTables(db)
    const placeholders = cacheKeys.map(() => "?").join(",")
    const rows = await db
      .prepare(
        `SELECT cache_key, avatar_url, handle, updated_at
         FROM meta_avatar_cache
         WHERE cache_key IN (${placeholders}) AND updated_at > ?`,
      )
      .bind(...cacheKeys, cutoff)
      .all<{ cache_key: string; avatar_url: string | null; handle: string | null; updated_at: number }>()

    for (const row of rows.results ?? []) {
      result[row.cache_key] = {
        avatarUrl: row.avatar_url ?? undefined,
        handle: row.handle ?? undefined,
        updatedAt: Number(row.updated_at),
      }
    }
    return result
  }

  const store = await loadDevStore()
  for (const key of cacheKeys) {
    const entry = store.avatars[key]
    if (entry && entry.updatedAt > cutoff) {
      result[key] = entry
    }
  }
  return result
}

export async function upsertCachedMetaAvatars(
  db: D1DatabaseLike | null,
  entries: Record<string, { avatarUrl?: string; handle?: string }>,
): Promise<void> {
  const pairs = Object.entries(entries)
  if (pairs.length === 0) return
  const now = Math.floor(Date.now() / 1000)

  if (db) {
    try {
      await ensureViralTables(db)
      for (const [cacheKey, val] of pairs) {
        await db
          .prepare(
            `INSERT INTO meta_avatar_cache (cache_key, avatar_url, handle, updated_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(cache_key) DO UPDATE SET
               avatar_url = excluded.avatar_url,
               handle = excluded.handle,
               updated_at = excluded.updated_at`,
          )
          .bind(cacheKey, val.avatarUrl ?? null, val.handle ?? null, now)
          .run()
      }
    } catch {
      // Avatar caching is best-effort; never fail request or crash isolate on transient SQLite lock.
    }
    return
  }

  const store = await loadDevStore()
  for (const [cacheKey, val] of pairs) {
    store.avatars[cacheKey] = {
      avatarUrl: val.avatarUrl,
      handle: val.handle,
      updatedAt: now,
    }
  }
  await saveDevStore(store)
}

/* -------------------------------------------------------------------------- */
/* Anonymous Global Percentile Engine                                         */
/* -------------------------------------------------------------------------- */

interface MetricSpec {
  metricKey: string
  id: string
  label: string
  bucketSize: number
  maxBucket: number
  /** Seeded baseline distribution [bucketIndex, weight] so percentiles feel realistic on Day 1. */
  prior: ReadonlyArray<readonly [number, number]>
  formatValue: (val: number) => string
  formatHeadline: (pct: number, val: number) => string
  invert?: boolean
}

const METRIC_SPECS: Record<string, MetricSpec> = {
  "yt:night_owl_pct": {
    metricKey: "yt:night_owl_pct",
    id: "night_owl",
    label: "Night Owl",
    bucketSize: 5,
    maxBucket: 20,
    prior: [
      [0, 35], [1, 70], [2, 130], [3, 190], [4, 210], [5, 185], [6, 145],
      [7, 105], [8, 72], [9, 46], [10, 28], [11, 18], [12, 11], [13, 7], [14, 4], [15, 2],
    ],
    formatValue: (v) => `${Math.round(v)}% after 10 PM`,
    formatHeadline: (pct) =>
      pct >= 50
        ? `More late-night than ${pct}% of YouTube viewers`
        : `Earlier schedule than ${100 - pct}% of YouTube viewers`,
  },
  "yt:daily_avg": {
    metricKey: "yt:daily_avg",
    id: "daily_pace",
    label: "Watch Pace",
    bucketSize: 2,
    maxBucket: 40,
    prior: [
      [0, 95], [1, 190], [2, 240], [3, 210], [4, 155], [5, 115], [6, 82],
      [7, 58], [8, 40], [9, 28], [10, 20], [12, 14], [15, 9], [20, 5], [25, 3],
    ],
    formatValue: (v) => `${v.toFixed(1)} views / day`,
    formatHeadline: (pct) =>
      pct >= 50
        ? `Heavier daily watch pace than ${pct}% of viewers`
        : `More selective daily pace than ${100 - pct}% of viewers`,
  },
  "yt:longest_streak": {
    metricKey: "yt:longest_streak",
    id: "streak",
    label: "Loyalty Streak",
    bucketSize: 10,
    maxBucket: 50,
    prior: [
      [0, 140], [1, 210], [2, 205], [3, 165], [4, 128], [5, 98], [6, 75],
      [7, 58], [8, 45], [9, 34], [10, 26], [12, 22], [15, 18], [20, 12], [30, 8],
    ],
    formatValue: (v) => `${Math.round(v)}-day streak`,
    formatHeadline: (pct) => `Longer YouTube streak than ${pct}% of viewers`,
  },
  "sp:total_hours": {
    metricKey: "sp:total_hours",
    id: "listening_hours",
    label: "Listening Volume",
    bucketSize: 50,
    maxBucket: 60,
    prior: [
      [0, 110], [1, 165], [2, 195], [3, 180], [4, 155], [5, 125], [6, 98],
      [7, 74], [8, 56], [9, 42], [10, 32], [12, 24], [15, 16], [20, 10], [30, 6],
    ],
    formatValue: (v) => `${Math.round(v).toLocaleString("en-US")} hr total`,
    formatHeadline: (pct) =>
      pct >= 50
        ? `More Spotify hours than ${pct}% of listeners`
        : `Lighter Spotify volume than ${100 - pct}% of listeners`,
  },
  "sp:skip_rate": {
    metricKey: "sp:skip_rate",
    id: "patience",
    label: "Track Patience",
    bucketSize: 5,
    maxBucket: 20,
    invert: true, // lower skip rate = more patient
    prior: [
      [1, 45], [2, 95], [3, 160], [4, 210], [5, 220], [6, 185], [7, 130],
      [8, 90], [9, 60], [10, 38], [11, 24], [12, 15], [14, 8],
    ],
    formatValue: (v) => `${v.toFixed(1)}% skip rate`,
    formatHeadline: (pct) =>
      pct >= 50
        ? `More patient listener than ${pct}% of Spotify users`
        : `Faster track skipper than ${100 - pct}% of Spotify users`,
  },
  "sp:longest_streak": {
    metricKey: "sp:longest_streak",
    id: "streak",
    label: "Daily Streak",
    bucketSize: 10,
    maxBucket: 50,
    prior: [
      [0, 120], [1, 190], [2, 195], [3, 160], [4, 135], [5, 105], [6, 82],
      [7, 64], [8, 48], [9, 36], [10, 28], [12, 22], [15, 18], [20, 14], [30, 10],
    ],
    formatValue: (v) => `${Math.round(v)}-day streak`,
    formatHeadline: (pct) => `Longer listening streak than ${pct}% of Spotify users`,
  },
  "ytm:night_owl_pct": {
    metricKey: "ytm:night_owl_pct",
    id: "night_owl",
    label: "Night Owl",
    bucketSize: 5,
    maxBucket: 20,
    prior: [
      [0, 40], [1, 80], [2, 140], [3, 195], [4, 210], [5, 175], [6, 135],
      [7, 98], [8, 65], [9, 42], [10, 26], [11, 16], [12, 10], [14, 5],
    ],
    formatValue: (v) => `${Math.round(v)}% after 10 PM`,
    formatHeadline: (pct) =>
      pct >= 50
        ? `More late-night than ${pct}% of YT Music listeners`
        : `Earlier listening schedule than ${100 - pct}% of YT Music users`,
  },
  "ytm:longest_streak": {
    metricKey: "ytm:longest_streak",
    id: "streak",
    label: "Daily Streak",
    bucketSize: 10,
    maxBucket: 50,
    prior: [
      [0, 145], [1, 215], [2, 195], [3, 155], [4, 120], [5, 92], [6, 70],
      [7, 52], [8, 40], [10, 28], [12, 18], [15, 12], [20, 8],
    ],
    formatValue: (v) => `${Math.round(v)}-day streak`,
    formatHeadline: (pct) => `Longer listening streak than ${pct}% of YT Music users`,
  },
  "ytm:daily_avg": {
    metricKey: "ytm:daily_avg",
    id: "daily_pace",
    label: "Play Pace",
    bucketSize: 2,
    maxBucket: 40,
    prior: [
      [0, 105], [1, 195], [2, 230], [3, 195], [4, 145], [5, 108], [6, 78],
      [7, 54], [8, 38], [10, 24], [12, 16], [15, 10], [20, 5],
    ],
    formatValue: (v) => `${v.toFixed(1)} plays / day`,
    formatHeadline: (pct) =>
      pct >= 50
        ? `Heavier daily play pace than ${pct}% of YT Music listeners`
        : `More selective daily pace than ${100 - pct}% of YT Music listeners`,
  },
  "am:total_hours": {
    metricKey: "am:total_hours",
    id: "listening_hours",
    label: "Listening Volume",
    bucketSize: 50,
    maxBucket: 60,
    prior: [
      [0, 115], [1, 170], [2, 195], [3, 178], [4, 150], [5, 120], [6, 94],
      [7, 72], [8, 54], [9, 40], [10, 30], [12, 22], [15, 15], [20, 9],
    ],
    formatValue: (v) => `${Math.round(v).toLocaleString("en-US")} hr total`,
    formatHeadline: (pct) =>
      pct >= 50
        ? `More Apple Music hours than ${pct}% of listeners`
        : `Lighter listening volume than ${100 - pct}% of Apple Music users`,
  },
  "am:completion_pct": {
    metricKey: "am:completion_pct",
    id: "completion",
    label: "Track Completion",
    bucketSize: 5,
    maxBucket: 20,
    prior: [
      [4, 20], [6, 48], [8, 95], [10, 165], [11, 205], [12, 215], [13, 185],
      [14, 145], [15, 105], [16, 68], [17, 40], [18, 20], [19, 8],
    ],
    formatValue: (v) => `${Math.round(v)}% finished naturally`,
    formatHeadline: (pct) =>
      pct >= 50
        ? `Higher full-track completion than ${pct}% of Apple Music users`
        : `Faster track skipper than ${100 - pct}% of Apple Music users`,
  },
  "am:longest_streak": {
    metricKey: "am:longest_streak",
    id: "streak",
    label: "Daily Streak",
    bucketSize: 10,
    maxBucket: 50,
    prior: [
      [0, 125], [1, 192], [2, 192], [3, 158], [4, 130], [5, 102], [6, 80],
      [7, 62], [8, 46], [10, 30], [12, 20], [15, 14], [20, 9],
    ],
    formatValue: (v) => `${Math.round(v)}-day streak`,
    formatHeadline: (pct) => `Longer listening streak than ${pct}% of Apple Music users`,
  },
}

function toBucket(spec: MetricSpec, value: number): number {
  return Math.max(0, Math.min(spec.maxBucket, Math.floor(value / spec.bucketSize)))
}

function computePercentileFromHistogram(
  spec: MetricSpec,
  value: number,
  liveBuckets: Map<number, number>,
): { percentile: number; sampleSize: number } {
  const combined = new Map<number, number>()
  for (const [b, w] of spec.prior) {
    combined.set(b, (combined.get(b) ?? 0) + w)
  }
  for (const [b, count] of liveBuckets.entries()) {
    combined.set(b, (combined.get(b) ?? 0) + count)
  }

  const targetBucket = toBucket(spec, value)
  let total = 0
  let strictlyBelow = 0
  let equal = 0

  for (const [b, count] of combined.entries()) {
    total += count
    if (spec.invert) {
      if (b > targetBucket) strictlyBelow += count
      else if (b === targetBucket) equal += count
    } else {
      if (b < targetBucket) strictlyBelow += count
      else if (b === targetBucket) equal += count
    }
  }

  const rawPct = total > 0 ? ((strictlyBelow + equal * 0.5) / total) * 100 : 50
  const percentile = Math.min(99, Math.max(1, Math.round(rawPct)))
  return { percentile, sampleSize: Math.round(total) }
}

export async function recordAndComputeBenchmarks(
  db: D1DatabaseLike | null,
  input: BenchmarkRequest,
): Promise<{ badges: GlobalPercentileBadge[]; highlight: GlobalPercentileBadge | null }> {
  const candidates: Array<{ spec: MetricSpec; value: number }> = []

  if (input.platform === "youtube") {
    if (typeof input.metrics.nightOwlPct === "number") {
      candidates.push({ spec: METRIC_SPECS["yt:night_owl_pct"], value: input.metrics.nightOwlPct })
    }
    if (typeof input.metrics.longestStreak === "number" && input.metrics.longestStreak > 0) {
      candidates.push({ spec: METRIC_SPECS["yt:longest_streak"], value: input.metrics.longestStreak })
    }
    if (typeof input.metrics.dailyAverage === "number" && input.metrics.dailyAverage > 0) {
      candidates.push({ spec: METRIC_SPECS["yt:daily_avg"], value: input.metrics.dailyAverage })
    }
  } else if (input.platform === "youtube-music") {
    if (typeof input.metrics.nightOwlPct === "number") {
      candidates.push({ spec: METRIC_SPECS["ytm:night_owl_pct"], value: input.metrics.nightOwlPct })
    }
    if (typeof input.metrics.longestStreak === "number" && input.metrics.longestStreak > 0) {
      candidates.push({ spec: METRIC_SPECS["ytm:longest_streak"], value: input.metrics.longestStreak })
    }
    if (typeof input.metrics.dailyAverage === "number" && input.metrics.dailyAverage > 0) {
      candidates.push({ spec: METRIC_SPECS["ytm:daily_avg"], value: input.metrics.dailyAverage })
    }
  } else if (input.platform === "apple-music") {
    if (typeof input.metrics.totalHours === "number" && input.metrics.totalHours > 0) {
      candidates.push({ spec: METRIC_SPECS["am:total_hours"], value: input.metrics.totalHours })
    }
    if (typeof input.metrics.completionPct === "number") {
      candidates.push({ spec: METRIC_SPECS["am:completion_pct"], value: input.metrics.completionPct })
    }
    if (typeof input.metrics.longestStreak === "number" && input.metrics.longestStreak > 0) {
      candidates.push({ spec: METRIC_SPECS["am:longest_streak"], value: input.metrics.longestStreak })
    }
  } else {
    if (typeof input.metrics.totalHours === "number" && input.metrics.totalHours > 0) {
      candidates.push({ spec: METRIC_SPECS["sp:total_hours"], value: input.metrics.totalHours })
    }
    if (typeof input.metrics.skipRate === "number") {
      candidates.push({ spec: METRIC_SPECS["sp:skip_rate"], value: input.metrics.skipRate })
    }
    if (typeof input.metrics.longestStreak === "number" && input.metrics.longestStreak > 0) {
      candidates.push({ spec: METRIC_SPECS["sp:longest_streak"], value: input.metrics.longestStreak })
    }
  }

  const badges: GlobalPercentileBadge[] = []

  if (db) {
    await ensureViralTables(db)
  }
  const devStore = db ? null : await loadDevStore()
  let devMutated = false

  for (const { spec, value } of candidates) {
    const bucket = toBucket(spec, value)
    if (input.submitAnonymous) {
      if (db) {
        await db
          .prepare(
            `INSERT INTO percentile_buckets (metric_key, bucket, sample_count)
             VALUES (?, ?, 1)
             ON CONFLICT(metric_key, bucket) DO UPDATE SET sample_count = sample_count + 1`,
          )
          .bind(spec.metricKey, bucket)
          .run()
      } else if (devStore) {
        const key = `${spec.metricKey}:${bucket}`
        devStore.buckets[key] = (devStore.buckets[key] ?? 0) + 1
        devMutated = true
      }
    }

    const liveMap = new Map<number, number>()
    if (db) {
      const rows = await db
        .prepare(`SELECT bucket, sample_count FROM percentile_buckets WHERE metric_key = ?`)
        .bind(spec.metricKey)
        .all<{ bucket: number; sample_count: number }>()
      for (const row of rows.results ?? []) {
        liveMap.set(Number(row.bucket), Number(row.sample_count))
      }
    } else if (devStore) {
      const prefix = `${spec.metricKey}:`
      for (const [k, count] of Object.entries(devStore.buckets)) {
        if (k.startsWith(prefix)) {
          liveMap.set(Number(k.slice(prefix.length)), count)
        }
      }
    }

    const { percentile, sampleSize } = computePercentileFromHistogram(spec, value, liveMap)
    badges.push({
      id: spec.id,
      label: spec.label,
      percentile,
      headline: spec.formatHeadline(percentile, value),
      valueLabel: spec.formatValue(value),
      sampleSize,
    })
  }

  if (devStore && devMutated) {
    await saveDevStore(devStore)
  }

  const highlight =
    badges.length > 0
      ? [...badges].sort((a, b) => b.percentile - a.percentile)[0]
      : null

  return { badges, highlight }
}
