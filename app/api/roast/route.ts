import type { NextRequest } from "next/server"

import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { consumeRateLimit, isPassRevoked } from "@/lib/plus-db"
import { sha256Hex, verifyPlusToken } from "@/lib/plus-token"
import {
  RECAP_PLUS_DURATION_SECONDS,
  ROAST_FULL_DAILY_LIMIT,
  ROAST_FULL_PASS_LIMIT,
  ROAST_PREVIEW_DAILY_LIMIT,
  ROAST_PREVIEW_HOURLY_LIMIT,
} from "@/lib/recap-plus-config"
import {
  roastRequestSchema,
  type RoastFullResult,
  type RoastPreviewResult,
  type RoastTone,
} from "@/lib/roast-schema"

const DEFAULT_REPLICATE_MODEL = "google/gemini-3-flash"

const TONE_GUIDANCE: Record<RoastTone, string> = {
  savage:
    "Razor-sharp, hilarious internet-culture roast (like Reddit / Pudding.cool's 'How Bad Is Your Spotify'). Teasing, specific, witty, playful — never hateful, slurs, or genuinely cruel.",
  therapist:
    "Witty, perceptive pop-psychology therapist gently psychoanalyzing their viewing/listening comfort loops, emotional crutches, and late-night coping mechanisms with dry humor.",
  hype:
    "Dramatic late-night awards-show host celebrating their iconic niche taste and dedication with over-the-top affectionate hype and clever callbacks to their top creators/artists.",
}

function buildLanguageInstruction(locale: string): string {
  const map: Record<string, string> = {
    de: "Write all text values in natural, idiomatic German.",
    fr: "Write all text values in natural, idiomatic French.",
    es: "Write all text values in natural, idiomatic Spanish.",
    ja: "Write all text values in natural, witty Japanese.",
  }
  return map[locale] || "Write all text values in sharp, punchy English."
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim()
  const firstBrace = cleaned.indexOf("{")
  const lastBrace = cleaned.lastIndexOf("}")
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error("Model did not return JSON")
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>
}

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  )
}

async function callReplicateGemini(input: {
  systemInstruction: string
  prompt: string
  maxOutputTokens: number
}): Promise<{ text: string; model: string }> {
  const token = process.env.REPLICATE_API_TOKEN?.trim()
  if (!token) {
    throw new Error("REPLICATE_API_TOKEN is not configured")
  }
  const model = process.env.REPLICATE_ROAST_MODEL?.trim() || DEFAULT_REPLICATE_MODEL

  const response = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "wait=60",
    },
    body: JSON.stringify({
      input: {
        prompt: input.prompt,
        system_instruction: input.systemInstruction,
        thinking_level: "minimal",
        temperature: 0.9,
        max_output_tokens: input.maxOutputTokens,
      },
    }),
    cache: "no-store",
  })

  const data = (await response.json()) as {
    status?: string
    output?: string | string[]
    error?: string
    detail?: string
    urls?: { get?: string }
  }

  if (!response.ok) {
    throw new Error(data.detail || data.error || `Replicate API error (${response.status})`)
  }

  let finalData = data
  const pollUrl = finalData.urls?.get
  // Fallback short poll if Prefer: wait returned while still processing
  if (finalData.status && finalData.status !== "succeeded" && pollUrl) {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1200))
      const pollRes = await fetch(pollUrl, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      })
      finalData = (await pollRes.json()) as typeof finalData
      if (finalData.status === "succeeded" || finalData.status === "failed" || finalData.status === "canceled") {
        break
      }
    }
  }

  if (finalData.status !== "succeeded") {
    throw new Error(finalData.error || `Prediction ended with status: ${finalData.status ?? "unknown"}`)
  }

  const text = Array.isArray(finalData.output)
    ? finalData.output.join("")
    : typeof finalData.output === "string"
      ? finalData.output
      : ""

  if (!text.trim()) {
    throw new Error("Empty model output")
  }

  return { text, model }
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") || "0")
  if (contentLength > 12_000) {
    return Response.json({ error: "Summary payload too large" }, { status: 413 })
  }

  const body = await request.json().catch(() => null)
  const parsed = roastRequestSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: "Invalid roast summary payload" }, { status: 400 })
  }

  const { mode, tone, summary } = parsed.data
  const cf = await getRuntimeCloudflareContext()

  if (mode === "preview") {
    const ipHash = (await sha256Hex(`roast-preview:${getClientIp(request)}`)).slice(0, 24)
    const hourly = await consumeRateLimit(cf.db, {
      bucketKey: `roast_preview_1h:${ipHash}`,
      limit: ROAST_PREVIEW_HOURLY_LIMIT,
      windowSeconds: 3600,
    })
    if (!hourly.allowed) {
      return Response.json(
        { error: "Free preview limit reached for this hour. Unlock Recap Plus for full 3-tone AI diagnoses." },
        { status: 429 },
      )
    }
    const daily = await consumeRateLimit(cf.db, {
      bucketKey: `roast_preview_24h:${ipHash}`,
      limit: ROAST_PREVIEW_DAILY_LIMIT,
      windowSeconds: 86400,
    })
    if (!daily.allowed) {
      return Response.json(
        { error: "Daily free preview limit reached. Unlock Recap Plus for full 3-tone AI diagnoses." },
        { status: 429 },
      )
    }
  }

  if (mode === "full") {
    const authHeader = request.headers.get("authorization") || ""
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : ""
    const verified = await verifyPlusToken(bearerToken)
    if (!verified) {
      return Response.json({ error: "Recap Plus pass required for full AI diagnosis" }, { status: 402 })
    }

    if (await isPassRevoked(cf.db, verified.sid)) {
      return Response.json({ error: "This Recap Plus pass is no longer active." }, { status: 402 })
    }

    const passHash = (await sha256Hex(`roast-full:${verified.sid}`)).slice(0, 24)
    const daily = await consumeRateLimit(cf.db, {
      bucketKey: `roast_full_24h:${passHash}`,
      limit: ROAST_FULL_DAILY_LIMIT,
      windowSeconds: 86400,
    })
    if (!daily.allowed) {
      return Response.json(
        { error: "You have reached today's fair-use AI diagnosis limit. Please try again tomorrow." },
        { status: 429 },
      )
    }
    const total = await consumeRateLimit(cf.db, {
      bucketKey: `roast_full_pass:${passHash}`,
      limit: ROAST_FULL_PASS_LIMIT,
      windowSeconds: RECAP_PLUS_DURATION_SECONDS,
    })
    if (!total.allowed) {
      return Response.json(
        { error: "This pass has reached its fair-use AI diagnosis limit. All local video, card, and CSV exports remain unlocked." },
        { status: 429 },
      )
    }
  }

  const platformName = summary.platform === "spotify" ? "Spotify listening" : "YouTube watch"
  const langRule = buildLanguageInstruction(summary.locale)

  try {
    if (mode === "preview") {
      const systemInstruction = `You are a witty internet culture critic giving a quick teaser roast of someone's ${platformName} history.
${TONE_GUIDANCE.savage}
${langRule}
Return ONLY valid JSON (no markdown fences) matching:
{
  "badge": "3-5 word punchy persona badge",
  "teaserLines": ["line 1 specifically calling out their #1 creator/artist or top repeat", "line 2 calling out their peak hour, streak, or daily volume"],
  "verdict": "1 crisp thermal-receipt stamp verdict (max 14 words)"
}`

      const { text, model } = await callReplicateGemini({
        systemInstruction,
        prompt: `Write a teaser roast for this anonymized ${platformName} summary:\n${JSON.stringify(summary)}`,
        maxOutputTokens: 350,
      })

      const json = extractJsonObject(text)
      const lines = Array.isArray(json.teaserLines) ? json.teaserLines.map(String).filter(Boolean) : []
      const preview: RoastPreviewResult = {
        badge: String(json.badge || "Certified Algorithm Regular").slice(0, 64),
        teaserLines: [
          lines[0] || "Your top creator practically pays rent inside your attention span.",
          lines[1] || "Your peak viewing hour says your sleep schedule is purely theoretical.",
        ],
        verdict: String(json.verdict || "Chronically online, oddly consistent, zero regrets.").slice(0, 140),
        model,
      }
      return Response.json(preview)
    }

    const systemInstruction = `You are writing a full personalized diagnosis of someone's ${platformName} history.
Tone: ${TONE_GUIDANCE[tone]}
${langRule}
Return ONLY valid JSON (no markdown fences) matching:
{
  "badge": "3-5 word memorable persona badge",
  "headline": "bold 6-11 word editorial headline",
  "teaserLines": ["punchy opening line 1 referencing a real creator/artist", "punchy opening line 2 referencing a real habit/repeat"],
  "verdict": "1 crisp thermal-receipt stamp verdict (max 14 words)",
  "sections": [
    { "title": "short catchy section title", "body": "2-3 specific witty sentences citing their real numbers/names" }
  ],
  "prescription2027": "1 punchy prescription for 2027"
}
Provide exactly 4 items in "sections". Reference real creator/artist names, repeat titles, peak hours, and streaks from the summary.`

    const { text, model } = await callReplicateGemini({
      systemInstruction,
      prompt: `Generate the full ${tone} diagnosis for this anonymized ${platformName} summary:\n${JSON.stringify(summary)}`,
      maxOutputTokens: 1100,
    })

    const json = extractJsonObject(text)
    const rawSections = Array.isArray(json.sections) ? json.sections : []
    const sections = rawSections
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
      .slice(0, 4)
      .map((item) => ({
        title: String(item.title || "Obsession Audit").slice(0, 80),
        body: String(item.body || "").slice(0, 460),
      }))
      .filter((item) => item.body.length > 0)

    const lines = Array.isArray(json.teaserLines) ? json.teaserLines.map(String).filter(Boolean) : []
    const fullResult: RoastFullResult = {
      tone,
      badge: String(json.badge || "Algorithm Royalty").slice(0, 64),
      headline: String(json.headline || "A Masterclass in Digital Devotion").slice(0, 120),
      teaserLines: [
        lines[0] || "Your top creator practically owns your spare time.",
        lines[1] || "Your peak viewing clock is a bold rejection of circadian biology.",
      ],
      verdict: String(json.verdict || "Deeply committed to the niche, unapologetically online.").slice(0, 140),
      sections,
      prescription2027: String(json.prescription2027 || "Hydrate, stretch, and touch grass between marathons.").slice(0, 220),
      model,
    }

    return Response.json(fullResult)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not generate AI roast"
    return Response.json({ error: message }, { status: 502 })
  }
}
