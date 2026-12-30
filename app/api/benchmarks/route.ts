import type { NextRequest } from "next/server"

import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { consumeRateLimit, getClientIp } from "@/lib/plus-db"
import { sha256Hex } from "@/lib/plus-token"
import { benchmarkRequestSchema } from "@/lib/viral-schema"
import { recordAndComputeBenchmarks } from "@/lib/viral-store"

export async function POST(request: NextRequest) {
  let body: unknown = null
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 })
  }

  const parsed = benchmarkRequestSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: "Invalid benchmark metrics" }, { status: 400 })
  }

  const cf = await getRuntimeCloudflareContext()
  let allowSubmit = parsed.data.submitAnonymous

  // Prevent spam skewing the anonymous percentile histogram while still returning scores
  if (allowSubmit && cf.db) {
    const ipHash = (await sha256Hex(`bench:${parsed.data.platform}:${getClientIp(request.headers)}`)).slice(0, 24)
    const rate = await consumeRateLimit(cf.db, {
      bucketKey: `bench_submit_24h:${ipHash}`,
      limit: 5,
      windowSeconds: 86400,
    })
    if (!rate.allowed) {
      allowSubmit = false
    }
  }

  const result = await recordAndComputeBenchmarks(cf.db, {
    ...parsed.data,
    submitAnonymous: allowSubmit,
  })

  return Response.json(result, {
    headers: { "Cache-Control": "no-store" },
  })
}
