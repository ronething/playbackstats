export const DEFAULT_TOAPIS_MODEL = "gpt-5.4-mini-official"
export const DEFAULT_TOAPIS_FALLBACK_MODELS = ["gpt-5.4-nano-official", "gemini-4-hydrogen"] as const
export const TOAPIS_API_ORIGIN = "https://api.toapis.com/"
export const TOAPIS_MODEL_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/i

export type ChatReasoningEffort = "none" | "minimal" | "low" | "medium" | "high"

export interface ToapisChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }> | null
    }
    finish_reason?: string | null
  }>
  error?: { message?: string }
}

export interface ToapisChatPayload {
  model: string
  messages: Array<{ role: "system" | "user"; content: string }>
  response_format: { type: "json_object" }
  max_completion_tokens: number
  temperature?: number
  reasoning_effort?: ChatReasoningEffort
}

export interface CallToapisRoastInput {
  models: readonly string[]
  systemInstruction: string
  prompt: string
  maxOutputTokens: number
  timeoutMs: number
  apiKey?: string
  fetchImpl?: typeof fetch
}

export interface CallToapisRoastResult {
  model: string
  json: Record<string, unknown>
}

class NonRetryableToapisError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "NonRetryableToapisError"
  }
}

export function resolveToapisRoastModels(envPrimary?: string, envFallbacks?: string): string[] {
  const primary = envPrimary?.trim() || DEFAULT_TOAPIS_MODEL
  const rawFallbacks =
    envFallbacks !== undefined
      ? envFallbacks
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [...DEFAULT_TOAPIS_FALLBACK_MODELS]

  const seen = new Set<string>()
  const models: string[] = []
  for (const candidate of [primary, ...rawFallbacks]) {
    if (!seen.has(candidate)) {
      seen.add(candidate)
      models.push(candidate)
    }
  }
  return models
}

export function buildToapisChatPayload(input: {
  model: string
  systemInstruction: string
  prompt: string
  maxOutputTokens: number
}): ToapisChatPayload {
  const normalized = input.model.toLowerCase()
  const isGemini4 = normalized.startsWith("gemini-4")
  const isGemini3 = normalized.startsWith("gemini-3")
  const isGpt5 = normalized.startsWith("gpt-5")

  const payload: ToapisChatPayload = {
    model: input.model,
    messages: [
      { role: "system", content: input.systemInstruction },
      { role: "user", content: input.prompt },
    ],
    response_format: { type: "json_object" },
    max_completion_tokens: isGemini4 ? Math.max(input.maxOutputTokens, input.maxOutputTokens + 700) : input.maxOutputTokens,
  }

  if (isGemini4) {
    payload.reasoning_effort = "low"
  } else if (isGemini3) {
    payload.reasoning_effort = "minimal"
    payload.temperature = 0.9
  } else if (isGpt5) {
    payload.reasoning_effort = "none"
    payload.temperature = 0.9
  } else {
    payload.temperature = 0.9
  }

  return payload
}

export function extractChatCompletionText(data: ToapisChatCompletionResponse): string {
  const choice = data.choices?.[0]
  const rawContent = choice?.message?.content
  const text =
    typeof rawContent === "string"
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent
            .filter(
              (part) =>
                typeof part?.text === "string" && part.type !== "thinking" && part.type !== "reasoning",
            )
            .map((part) => part.text)
            .join("")
        : ""

  if (!text.trim()) {
    const finishReason = choice?.finish_reason
    throw new Error(finishReason ? `Empty model output (${finishReason})` : "Empty model output")
  }

  return text
}

export function extractJsonObject(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim()
  const firstBrace = cleaned.indexOf("{")
  const lastBrace = cleaned.lastIndexOf("}")
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error("Model did not return JSON")
  }
  const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as unknown
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Model did not return JSON object")
  }
  return parsed as Record<string, unknown>
}

async function readChatCompletionJson(response: Response): Promise<ToapisChatCompletionResponse> {
  const raw = await response.text()
  if (!raw) return {}
  try {
    return JSON.parse(raw) as ToapisChatCompletionResponse
  } catch {
    return { error: { message: `Non-JSON upstream response (${response.status})` } }
  }
}

async function callSingleToapisModel(input: {
  model: string
  systemInstruction: string
  prompt: string
  maxOutputTokens: number
  timeoutMs: number
  apiKey: string
  fetchImpl: typeof fetch
}): Promise<Record<string, unknown>> {
  const response = await input.fetchImpl(`${TOAPIS_API_ORIGIN}v1/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildToapisChatPayload(input)),
    cache: "no-store",
    signal: AbortSignal.timeout(input.timeoutMs),
  })

  const data = await readChatCompletionJson(response)

  if (!response.ok) {
    const message = data.error?.message || `ToAPIs API error (${response.status})`
    if (response.status === 401) {
      throw new NonRetryableToapisError(message)
    }
    throw new Error(message)
  }

  return extractJsonObject(extractChatCompletionText(data))
}

export async function callToapisRoast(input: CallToapisRoastInput): Promise<CallToapisRoastResult> {
  const apiKey = (input.apiKey ?? process.env.TOAPIS_API_KEY)?.trim()
  if (!apiKey) {
    throw new Error("TOAPIS_API_KEY is not configured")
  }

  if (input.models.length === 0) {
    throw new Error("Invalid TOAPIS_ROAST_MODEL configuration")
  }
  for (const model of input.models) {
    if (!TOAPIS_MODEL_PATTERN.test(model)) {
      throw new Error("Invalid TOAPIS_ROAST_MODEL configuration")
    }
  }

  const fetchImpl = input.fetchImpl ?? fetch
  const failures: string[] = []

  for (const model of input.models) {
    const startedAt = Date.now()
    try {
      const json = await callSingleToapisModel({
        model,
        systemInstruction: input.systemInstruction,
        prompt: input.prompt,
        maxOutputTokens: input.maxOutputTokens,
        timeoutMs: input.timeoutMs,
        apiKey,
        fetchImpl,
      })
      return { model, json }
    } catch (error) {
      if (error instanceof NonRetryableToapisError) {
        throw error
      }
      const elapsedMs = Date.now() - startedAt
      const message = error instanceof Error ? error.message : String(error)
      failures.push(`${model} (${elapsedMs}ms): ${message}`)
    }
  }

  throw new Error(failures.join(" | "))
}
