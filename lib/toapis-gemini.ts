export const DEFAULT_TOAPIS_MODEL = "gemini-4-hydrogen"
export const TOAPIS_API_ORIGIN = "https://api.toapis.com/"
export const TOAPIS_MODEL_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/i

export type GeminiThinkingConfig =
  | { thinkingBudget: number }
  | { thinkingLevel: "MINIMAL" | "LOW" | "MEDIUM" | "HIGH" | "XHIGH" }

export interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; thought?: boolean }> }
    finishReason?: string
  }>
  error?: { message?: string }
}

export interface ToapisGeminiPayload {
  systemInstruction: { parts: Array<{ text: string }> }
  contents: Array<{ role: "user"; parts: Array<{ text: string }> }>
  generationConfig: {
    temperature?: number
    maxOutputTokens: number
    responseMimeType: "application/json"
    thinkingConfig: GeminiThinkingConfig
  }
}

export interface CallToapisGeminiInput {
  model: string
  systemInstruction: string
  prompt: string
  maxOutputTokens: number
  apiKey?: string
  fetchImpl?: typeof fetch
}

export function resolveToapisRoastModel(envModel?: string): string {
  return envModel?.trim() || DEFAULT_TOAPIS_MODEL
}

export function resolveGeminiThinkingConfig(model: string): GeminiThinkingConfig {
  const normalized = model.toLowerCase()
  if (normalized.startsWith("gemini-2.")) {
    return { thinkingBudget: 0 }
  }
  if (normalized.startsWith("gemini-3")) {
    return { thinkingLevel: "MINIMAL" }
  }
  // Gemini 4 models (e.g. gemini-4-hydrogen) reject MINIMAL / thinkingBudget; LOW is the fastest supported level.
  return { thinkingLevel: "LOW" }
}

export function buildToapisGeminiPayload(input: {
  model: string
  systemInstruction: string
  prompt: string
  maxOutputTokens: number
}): ToapisGeminiPayload {
  const isGemini4 = input.model.toLowerCase().startsWith("gemini-4")
  return {
    systemInstruction: { parts: [{ text: input.systemInstruction }] },
    contents: [{ role: "user", parts: [{ text: input.prompt }] }],
    generationConfig: {
      ...(isGemini4 ? {} : { temperature: 0.9 }),
      maxOutputTokens: input.maxOutputTokens,
      responseMimeType: "application/json",
      thinkingConfig: resolveGeminiThinkingConfig(input.model),
    },
  }
}

export function extractGeminiResponseText(data: GeminiGenerateContentResponse): string {
  const parts = data.candidates?.[0]?.content?.parts ?? []
  const text = parts
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("")

  if (!text.trim()) {
    const finishReason = data.candidates?.[0]?.finishReason
    throw new Error(finishReason ? `Empty model output (${finishReason})` : "Empty model output")
  }

  return text
}

async function readGeminiJson(response: Response): Promise<GeminiGenerateContentResponse> {
  const raw = await response.text()
  if (!raw) return {}
  try {
    return JSON.parse(raw) as GeminiGenerateContentResponse
  } catch {
    return { error: { message: `Non-JSON upstream response (${response.status})` } }
  }
}

export async function callToapisGemini(input: CallToapisGeminiInput): Promise<string> {
  const apiKey = (input.apiKey ?? process.env.TOAPIS_API_KEY)?.trim()
  if (!apiKey) {
    throw new Error("TOAPIS_API_KEY is not configured")
  }

  const { model } = input
  if (!TOAPIS_MODEL_PATTERN.test(model)) {
    throw new Error("Invalid TOAPIS_ROAST_MODEL configuration")
  }

  const fetchImpl = input.fetchImpl ?? fetch
  const response = await fetchImpl(`${TOAPIS_API_ORIGIN}v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildToapisGeminiPayload(input)),
    cache: "no-store",
    signal: AbortSignal.timeout(45_000),
  })

  const data = await readGeminiJson(response)

  if (!response.ok) {
    throw new Error(data.error?.message || `ToAPIs API error (${response.status})`)
  }

  return extractGeminiResponseText(data)
}
