import { z } from "zod"

export const roastToneSchema = z.enum(["savage", "therapist", "hype"])
export type RoastTone = z.infer<typeof roastToneSchema>

export const roastSummarySchema = z.object({
  platform: z.enum(["youtube", "spotify", "youtube-music", "tiktok", "apple-music", "netflix"]),
  locale: z.string().max(12).default("en"),
  periodLabel: z.string().max(48),
  totalEvents: z.number().int().nonnegative(),
  totalHours: z.number().nonnegative().optional(),
  uniqueCreators: z.number().int().nonnegative(),
  dailyAverage: z.number().nonnegative(),
  nightOwlScore: z.number().min(0).max(100).optional(),
  peakHourLabel: z.string().max(24),
  favoriteDay: z.string().max(24),
  longestStreak: z.number().int().nonnegative(),
  busiestDay: z
    .object({
      date: z.string().max(32),
      metric: z.string().max(48),
      highlight: z.string().max(80).optional(),
    })
    .optional(),
  topCreators: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        metric: z.string().max(32),
      }),
    )
    .max(12),
  topRepeats: z
    .array(
      z.object({
        title: z.string().min(1).max(110),
        creator: z.string().max(80).optional(),
        plays: z.number().int().positive(),
      }),
    )
    .max(8),
  topGenres: z.array(z.string().min(1).max(40)).max(6).optional(),
})

export type RoastSummaryInput = z.infer<typeof roastSummarySchema>

export const roastRequestSchema = z.object({
  mode: z.enum(["preview", "full"]),
  tone: roastToneSchema.default("savage"),
  summary: roastSummarySchema,
})

export interface RoastPreviewResult {
  badge: string
  teaserLines: [string, string]
  verdict: string
}

export interface RoastFullResult extends RoastPreviewResult {
  tone: RoastTone
  headline: string
  sections: Array<{ title: string; body: string }>
  prescription2027: string
}
