import type { NextRequest } from "next/server"

import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { consumeRateLimit, getClientIp } from "@/lib/plus-db"
import { sha256Hex } from "@/lib/plus-token"
import { createShareRequestSchema } from "@/lib/viral-schema"
import { createSharedSnapshot } from "@/lib/viral-store"

const MAX_SHARE_PAYLOAD_CHARS = 28_000

export async function POST(request: NextRequest) {
  const rawBody = await request.text().catch(() => "")
  if (!rawBody || rawBody.length > MAX_SHARE_PAYLOAD_CHARS) {
    return Response.json({ error: "Share snapshot payload too large" }, { status: 413 })
  }

  let body: unknown = null
  try {
    body = JSON.parse(rawBody)
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 })
  }

  const parsed = createShareRequestSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: "Invalid share snapshot payload" }, { status: 400 })
  }

  const cf = await getRuntimeCloudflareContext()
  if (cf.db) {
    const ipHash = (await sha256Hex(`share-create:${getClientIp(request.headers)}`)).slice(0, 24)
    const rate = await consumeRateLimit(cf.db, {
      bucketKey: `share_create_1h:${ipHash}`,
      limit: 20,
      windowSeconds: 3600,
    })
    if (!rate.allowed) {
      return Response.json(
        { error: "Too many share links created this hour. Please wait a bit and try again." },
        { status: 429 },
      )
    }
  }

  const created = await createSharedSnapshot(cf.db, parsed.data.payload)
  const origin = request.nextUrl.origin

  return Response.json(
    {
      slug: created.slug,
      path: `/s/${created.slug}`,
      url: `${origin}/s/${created.slug}`,
      ogImageUrl: `${origin}/api/share/${created.slug}/og`,
      deleteToken: created.deleteToken,
      expiresAt: created.expiresAt,
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  )
}
