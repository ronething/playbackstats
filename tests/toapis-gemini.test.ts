import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import {
  buildToapisGeminiPayload,
  callToapisGemini,
  DEFAULT_TOAPIS_MODEL,
  extractGeminiResponseText,
  resolveGeminiThinkingConfig,
  resolveToapisRoastModel,
} from "../lib/toapis-gemini.ts"

test("resolveToapisRoastModel defaults to gemini-4-hydrogen and respects trimmed env overrides", () => {
  assert.equal(DEFAULT_TOAPIS_MODEL, "gemini-4-hydrogen")
  assert.equal(resolveToapisRoastModel(undefined), "gemini-4-hydrogen")
  assert.equal(resolveToapisRoastModel("   "), "gemini-4-hydrogen")
  assert.equal(resolveToapisRoastModel("  gemini-4-hydrogen-official  "), "gemini-4-hydrogen-official")
})

test("resolveGeminiThinkingConfig selects model-compatible thinking settings", () => {
  assert.deepEqual(resolveGeminiThinkingConfig("gemini-4-hydrogen"), { thinkingLevel: "LOW" })
  assert.deepEqual(resolveGeminiThinkingConfig("gemini-4-hydrogen-official"), { thinkingLevel: "LOW" })
  assert.deepEqual(resolveGeminiThinkingConfig("gemini-3-flash-preview-official"), { thinkingLevel: "MINIMAL" })
  assert.deepEqual(resolveGeminiThinkingConfig("gemini-2.5-flash-official"), { thinkingBudget: 0 })
})

test("buildToapisGeminiPayload omits ignored temperature on Gemini 4 and keeps JSON mode", () => {
  const gemini4Payload = buildToapisGeminiPayload({
    model: "gemini-4-hydrogen",
    systemInstruction: "Return JSON only.",
    prompt: "Roast this summary.",
    maxOutputTokens: 1200,
  })

  assert.equal(gemini4Payload.generationConfig.responseMimeType, "application/json")
  assert.equal(gemini4Payload.generationConfig.maxOutputTokens, 1200)
  assert.deepEqual(gemini4Payload.generationConfig.thinkingConfig, { thinkingLevel: "LOW" })
  assert.equal("temperature" in gemini4Payload.generationConfig, false)

  const gemini3Payload = buildToapisGeminiPayload({
    model: "gemini-3-flash-preview-official",
    systemInstruction: "Return JSON only.",
    prompt: "Roast this summary.",
    maxOutputTokens: 350,
  })

  assert.equal(gemini3Payload.generationConfig.temperature, 0.9)
  assert.deepEqual(gemini3Payload.generationConfig.thinkingConfig, { thinkingLevel: "MINIMAL" })
})

test("extractGeminiResponseText strips thought parts and surfaces finishReason on empty output", () => {
  const text = extractGeminiResponseText({
    candidates: [
      {
        content: {
          parts: [
            { text: "internal reasoning...", thought: true },
            { text: '{"badge":"Night Owl",' },
            { text: '"verdict":"No sleep detected."}' },
          ],
        },
        finishReason: "STOP",
      },
    ],
  })
  assert.equal(text, '{"badge":"Night Owl","verdict":"No sleep detected."}')

  assert.throws(
    () =>
      extractGeminiResponseText({
        candidates: [
          {
            content: { parts: [{ text: "thinking only", thought: true }] },
            finishReason: "MAX_TOKENS",
          },
        ],
      }),
    /Empty model output \(MAX_TOKENS\)/,
  )
})

test("callToapisGemini sends generateContent request to ToAPIs and validates inputs/errors", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const mockFetch: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init })
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                { text: "drafting", thought: true },
                { text: '{"badge":"Chronically Online"}' },
              ],
            },
            finishReason: "STOP",
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    )
  }

  const output = await callToapisGemini({
    model: DEFAULT_TOAPIS_MODEL,
    systemInstruction: "system",
    prompt: "user",
    maxOutputTokens: 1200,
    apiKey: "test-key",
    fetchImpl: mockFetch,
  })

  assert.equal(output, '{"badge":"Chronically Online"}')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, "https://api.toapis.com/v1beta/models/gemini-4-hydrogen:generateContent")
  assert.equal((calls[0].init?.headers as Record<string, string>)?.Authorization, "Bearer test-key")

  const sentBody = JSON.parse(String(calls[0].init?.body))
  assert.deepEqual(sentBody.generationConfig.thinkingConfig, { thinkingLevel: "LOW" })

  await assert.rejects(
    () =>
      callToapisGemini({
        model: DEFAULT_TOAPIS_MODEL,
        systemInstruction: "system",
        prompt: "user",
        maxOutputTokens: 1200,
        apiKey: "",
        fetchImpl: mockFetch,
      }),
    /TOAPIS_API_KEY is not configured/,
  )

  await assert.rejects(
    () =>
      callToapisGemini({
        model: "gemini-4-hydrogen/../../evil",
        systemInstruction: "system",
        prompt: "user",
        maxOutputTokens: 1200,
        apiKey: "test-key",
        fetchImpl: mockFetch,
      }),
    /Invalid TOAPIS_ROAST_MODEL configuration/,
  )

  const errorFetch: typeof fetch = async () =>
    new Response(JSON.stringify({ error: { message: "Upstream rate limit" } }), { status: 429 })

  await assert.rejects(
    () =>
      callToapisGemini({
        model: DEFAULT_TOAPIS_MODEL,
        systemInstruction: "system",
        prompt: "user",
        maxOutputTokens: 1200,
        apiKey: "test-key",
        fetchImpl: errorFetch,
      }),
    /Upstream rate limit/,
  )
})

test("roast route uses ToAPIs Gemini helper without legacy gemini-3-flash default", () => {
  const routeSource = readFileSync(new URL("../app/api/roast/route.ts", import.meta.url), "utf8")
  assert.doesNotMatch(routeSource, /gemini-3-flash/)
  assert.match(routeSource, /resolveToapisRoastModel\(process\.env\.TOAPIS_ROAST_MODEL\)/)
})
