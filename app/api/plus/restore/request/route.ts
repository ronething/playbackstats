import type { NextRequest } from "next/server"
import { z } from "zod"

import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import {
  canSendRestoreCode,
  consumeRateLimit,
  findActivePassByEmail,
  getClientIp,
  normalizeEmail,
  storeRestoreCode,
} from "@/lib/plus-db"
import { sendRestoreCodeEmail } from "@/lib/plus-email"
import { getSigningSecret, sha256Hex } from "@/lib/plus-token"

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const

const restoreRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(160),
})

function generateSixDigitCode(): string {
  const arr = new Uint32Array(1)
  crypto.getRandomValues(arr)
  return String(arr[0] % 1_000_000).padStart(6, "0")
}

export async function POST(request: NextRequest) {
  const raw = await request.json().catch(() => null)
  const parsed = restoreRequestSchema.safeParse(raw)
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Please enter a valid email address" },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  const cf = await getRuntimeCloudflareContext()
  if (!cf.db || !cf.email) {
    return Response.json(
      { error: "Email pass restoration is unavailable in this local environment." },
      { status: 503, headers: NO_STORE_HEADERS },
    )
  }

  const ipHash = (await sha256Hex(`restore:${getClientIp(request.headers)}`)).slice(0, 24)
  const ipLimit = await consumeRateLimit(cf.db, {
    bucketKey: `restore_ip:${ipHash}`,
    limit: 10,
    windowSeconds: 3600,
  })
  if (!ipLimit.allowed) {
    return Response.json(
      { error: "Too many restore attempts. Please wait a bit and try again." },
      { status: 429, headers: NO_STORE_HEADERS },
    )
  }

  const email = normalizeEmail(parsed.data.email)
  const activePass = await findActivePassByEmail(cf.db, email)

  // Always return the same generic success response to avoid exposing which emails have purchased.
  if (!activePass) {
    return Response.json({ sent: true }, { headers: NO_STORE_HEADERS })
  }

  const allowedCooldown = await canSendRestoreCode(cf.db, email)
  if (!allowedCooldown) {
    return Response.json({ sent: true }, { headers: NO_STORE_HEADERS })
  }

  const code = generateSixDigitCode()
  const codeHash = await sha256Hex(`restore-code:${email}:${code}:${getSigningSecret()}`)
  await storeRestoreCode(cf.db, { email, codeHash })

  try {
    await sendRestoreCodeEmail(cf.email, { to: email, code })
  } catch (error) {
    console.error("[restore email send failed]", error)
    return Response.json(
      { error: "Could not send verification email right now. Please try again shortly." },
      { status: 502, headers: NO_STORE_HEADERS },
    )
  }

  return Response.json({ sent: true }, { headers: NO_STORE_HEADERS })
}
