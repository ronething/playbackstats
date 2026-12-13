import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import {
  buildToapisChatPayload,
  callToapisRoast,
  DEFAULT_TOAPIS_FALLBACK_MODELS,
  DEFAULT_TOAPIS_MODEL,
  extractChatCompletionText,
  extractJsonObject,
  resolveToapisRoastModels,
} from "../lib/toapis-roast.ts"

test("resolveToapisRoastModels defaults to gpt-5.4-mini-official with deduplicated fallbacks", () => {
  assert.equal(DEFAULT_TOAPIS_MODEL, "gpt-5.4-mini-official")
  assert.deepEqual(resolveToapisRoastModels(undefined, undefined), [
    DEFAULT_TOAPIS_MODEL,
    ...DEFAULT_TOAPIS_FALLBACK_MODELS,
  ])
  assert.deepEqual(resolveToapisRoastModels("  gpt-5.4-nano-official ", undefined), [
    "gpt-5.4-nano-official",
    "gemini-4-hydrogen",
  ])
  assert.deepEqual(resolveToapisRoastModels("gpt-5.4-mini-official", "gemini-4-hydrogen, gpt-5.4-mini-official"), [
    "gpt-5.4-mini-official",
    "gemini-4-hydrogen",
  ])
  assert.deepEqual(resolveToapisRoastModels("gpt-5.4-mini-official", ""), ["gpt-5.4-mini-official"])
})

test("buildToapisChatPayload adapts reasoning_effort, temperature, and token headroom per model family", () => {
  const gpt5 = buildToapisChatPayload({
    model: "gpt-5.4-mini-official",
    systemInstruction: "Return JSON only.",
    prompt: "Roast this summary.",
    maxOutputTokens: 500,
  })
  assert.equal(gpt5.reasoning_effort, "none")
  assert.equal(gpt5.temperature, 0.9)
  assert.equal(gpt5.max_completion_tokens, 500)
  assert.deepEqual(gpt5.response_format, { type: "json_object" })

  const gemini4 = buildToapisChatPayload({
    model: "gemini-4-hydrogen",
    systemInstruction: "Return JSON only.",
    prompt: "Roast this summary.",
    maxOutputTokens: 500,
  })
  assert.equal(gemini4.reasoning_effort, "low")
  assert.equal("temperature" in gemini4, false)
  assert.equal(gemini4.max_completion_tokens, 1200)
})

test("extractChatCompletionText and extractJsonObject handle structured content and fenced JSON", () => {
  const text = extractChatCompletionText({
    choices: [
      {
        message: {
          content: [
            { type: "reasoning", text: "hidden thought" },
            { type: "text", text: '```json\n{"badge":"Night Owl","verdict":"No sleep."}\n```' },
          ],
        },
        finish_reason: "stop",
      },
    ],
  })
  assert.deepEqual(extractJsonObject(text), { badge: "Night Owl", verdict: "No sleep." })

  assert.throws(
    () =>
      extractChatCompletionText({
        choices: [{ message: { content: "" }, finish_reason: "length" }],
      }),
    /Empty model output \(length\)/,
  )
})

test("callToapisRoast falls back on timeout or upstream failure and stops immediately on 401", async () => {
  const attemptedModels: string[] = []
  const fallbackFetch: typeof fetch = async (input, init) => {
    assert.equal(String(input), "https://api.toapis.com/v1/chat/completions")
    const body = JSON.parse(String(init?.body)) as { model: string }
    attemptedModels.push(body.model)

    if (body.model === "gpt-5.4-mini-official") {
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError")
    }
    if (body.model === "gpt-5.4-nano-official") {
      return new Response(JSON.stringify({ error: { message: "Upstream unavailable" } }), { status: 503 })
    }
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: '{"badge":"Fallback Winner"}' }, finish_reason: "stop" }],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    )
  }

  const result = await callToapisRoast({
    models: ["gpt-5.4-mini-official", "gpt-5.4-nano-official", "gemini-4-hydrogen"],
    systemInstruction: "system",
    prompt: "user",
    maxOutputTokens: 500,
    timeoutMs: 15_000,
    apiKey: "test-key",
    fetchImpl: fallbackFetch,
  })

  assert.equal(result.model, "gemini-4-hydrogen")
  assert.deepEqual(result.json, { badge: "Fallback Winner" })
  assert.deepEqual(attemptedModels, ["gpt-5.4-mini-official", "gpt-5.4-nano-official", "gemini-4-hydrogen"])

  let authCalls = 0
  const unauthorizedFetch: typeof fetch = async () => {
    authCalls += 1
    return new Response(JSON.stringify({ error: { message: "Invalid API key" } }), { status: 401 })
  }

  await assert.rejects(
    () =>
      callToapisRoast({
        models: ["gpt-5.4-mini-official", "gpt-5.4-nano-official"],
        systemInstruction: "system",
        prompt: "user",
        maxOutputTokens: 500,
        timeoutMs: 15_000,
        apiKey: "bad-key",
        fetchImpl: unauthorizedFetch,
      }),
    /Invalid API key/,
  )
  assert.equal(authCalls, 1)
})

test("callToapisRoast validates config and summarizes all attempts when the whole chain fails", async () => {
  const alwaysFail: typeof fetch = async (_input, init) => {
    const body = JSON.parse(String(init?.body)) as { model: string }
    return new Response(JSON.stringify({ error: { message: `${body.model} unavailable` } }), { status: 503 })
  }

  await assert.rejects(
    () =>
      callToapisRoast({
        models: ["gpt-5.4-mini-official", "gemini-4-hydrogen"],
        systemInstruction: "system",
        prompt: "user",
        maxOutputTokens: 500,
        timeoutMs: 15_000,
        apiKey: "test-key",
        fetchImpl: alwaysFail,
      }),
    /gpt-5\.4-mini-official \(\d+ms\): gpt-5\.4-mini-official unavailable \| gemini-4-hydrogen \(\d+ms\): gemini-4-hydrogen unavailable/,
  )

  await assert.rejects(
    () =>
      callToapisRoast({
        models: ["gpt-5.4-mini-official/../bad"],
        systemInstruction: "system",
        prompt: "user",
        maxOutputTokens: 500,
        timeoutMs: 15_000,
        apiKey: "test-key",
        fetchImpl: alwaysFail,
      }),
    /Invalid TOAPIS_ROAST_MODEL configuration/,
  )
})

test("roast route uses ToAPIs chat fallback helper without legacy gemini-3-flash default", () => {
  const routeSource = readFileSync(new URL("../app/api/roast/route.ts", import.meta.url), "utf8")
  assert.doesNotMatch(routeSource, /gemini-3-flash/)
  assert.match(routeSource, /resolveToapisRoastModels\(/)
  assert.match(routeSource, /callToapisRoast\(/)
})
