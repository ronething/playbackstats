import { z } from "zod"

export const VIRAL_PLATFORM_VALUES = ["youtube", "youtube-music", "spotify", "apple-music"] as const
export type ViralPlatform = (typeof VIRAL_PLATFORM_VALUES)[number]

export const ORBIT_LAYOUT_VALUES = ["orbit", "top12", "story916"] as const
export type OrbitLayoutMode = (typeof ORBIT_LAYOUT_VALUES)[number]

export const ORBIT_PRO_THEME_VALUES = ["paper", "vinyl", "acid"] as const
export type OrbitProThemeId = (typeof ORBIT_PRO_THEME_VALUES)[number]

export const ORBIT_THEME_VALUES = [
  "cosmos",
  "midnight",
  "sunset",
  "emerald",
  "paper",
  "vinyl",
  "acid",
] as const
export type OrbitThemeId = (typeof ORBIT_THEME_VALUES)[number]

export const ORBIT_RING_SIZES = [8, 24, 50] as const
export type OrbitRingSize = (typeof ORBIT_RING_SIZES)[number]

const TRUSTED_AVATAR_HOSTS = new Set([
  "yt3.googleusercontent.com",
  "yt3.ggpht.com",
  "cdn-images.dzcdn.net",
  "e-cdns-images.dzcdn.net",
  "i.scdn.co",
  "image-cdn-ak.spotifycdn.com",
  "image-cdn-fa.spotifycdn.com",
  "mzstatic.com",
])

export function isTrustedAvatarImageUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") return false
    const host = parsed.hostname.toLowerCase()
    return (
      TRUSTED_AVATAR_HOSTS.has(host) ||
      (host.endsWith(".googleusercontent.com") && host.startsWith("yt3.")) ||
      host.endsWith(".spotifycdn.com") ||
      host.endsWith(".dzcdn.net") ||
      host.endsWith(".mzstatic.com")
    )
  } catch {
    return false
  }
}

export function isTrustedExternalEntityUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") return false
    const host = parsed.hostname.toLowerCase()
    return (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "music.youtube.com" ||
      host === "open.spotify.com" ||
      host === "music.apple.com"
    )
  } catch {
    return false
  }
}

const trustedAvatarUrlSchema = z
  .string()
  .max(500)
  .refine((value) => isTrustedAvatarImageUrl(value), "Untrusted avatar image host")

const trustedExternalUrlSchema = z
  .string()
  .max(300)
  .refine((value) => isTrustedExternalEntityUrl(value), "Untrusted external link host")

export const orbitItemSchema = z.object({
  rank: z.number().int().min(1).max(50),
  name: z.string().trim().min(1).max(80),
  metricLabel: z.string().trim().min(1).max(32),
  handle: z
    .string()
    .trim()
    .regex(/^@[A-Za-z0-9._-]{1,48}$/)
    .optional(),
  channelId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{2,64}$/)
    .optional(),
  avatarUrl: trustedAvatarUrlSchema.optional(),
  externalUrl: trustedExternalUrlSchema.optional(),
})

export type OrbitItem = z.infer<typeof orbitItemSchema>

export const globalPercentileBadgeSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(40),
  percentile: z.number().int().min(1).max(99),
  headline: z.string().trim().min(1).max(96),
  valueLabel: z.string().trim().min(1).max(40),
  sampleSize: z.number().int().nonnegative(),
})

export type GlobalPercentileBadge = z.infer<typeof globalPercentileBadgeSchema>

export const orbitSnapshotPayloadSchema = z.object({
  platform: z.enum(VIRAL_PLATFORM_VALUES),
  layout: z.enum(ORBIT_LAYOUT_VALUES).default("orbit"),
  displayName: z.string().trim().min(1).max(32).default("YOU"),
  centerEmoji: z.string().trim().max(8).optional(),
  periodLabel: z.string().trim().min(1).max(48),
  ringSize: z.union([z.literal(8), z.literal(24), z.literal(50)]),
  theme: z.enum(ORBIT_THEME_VALUES).default("cosmos"),
  heroMetric: z.string().trim().min(1).max(32),
  heroLabel: z.string().trim().min(1).max(48),
  archetypeTitle: z.string().trim().min(1).max(60),
  roastLine: z.string().trim().max(180).optional(),
  percentile: globalPercentileBadgeSchema.optional(),
  percentiles: z.array(globalPercentileBadgeSchema).max(3).optional(),
  items: z.array(orbitItemSchema).min(1).max(50),
  isSample: z.boolean().optional(),
})

export type OrbitSnapshotPayload = z.infer<typeof orbitSnapshotPayloadSchema>

export const createShareRequestSchema = z.object({
  kind: z.literal("orbit").default("orbit"),
  payload: orbitSnapshotPayloadSchema,
})

export const metaAvatarsRequestSchema = z.object({
  platform: z.enum(VIRAL_PLATFORM_VALUES),
  items: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(120),
        name: z.string().trim().min(1).max(100),
        channelId: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9_-]{2,64}$/)
          .optional(),
        trackUri: z.string().trim().max(80).optional(),
      }),
    )
    .min(1)
    .max(50),
})

export const benchmarkRequestSchema = z.object({
  platform: z.enum(VIRAL_PLATFORM_VALUES),
  submitAnonymous: z.boolean().default(true),
  metrics: z.object({
    nightOwlPct: z.number().min(0).max(100).optional(),
    dailyAverage: z.number().min(0).max(500).optional(),
    longestStreak: z.number().int().min(0).max(5000).optional(),
    totalHours: z.number().min(0).max(100_000).optional(),
    skipRate: z.number().min(0).max(100).optional(),
    completionPct: z.number().min(0).max(100).optional(),
  }),
})

export type BenchmarkRequest = z.infer<typeof benchmarkRequestSchema>

export const SHARE_SLUG_PATTERN = /^[a-z0-9]{6,14}$/
export const SHARE_TTL_SECONDS = 30 * 24 * 60 * 60
export const META_AVATAR_CACHE_TTL_SECONDS = 30 * 24 * 60 * 60
