import type { NextRequest } from "next/server"
import { z } from "zod"

import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import {
  consumeRateLimit,
  findActivePassByEmail,
  getClientIp,
  maskEmail,
  normalizeEmail,
  verifyStoredRestoreCode,
} from "@/lib/plus-db"
import { getSigningSecret, sha256Hex, signPlusToken } from "@/lib/plus-token"
import { RESTORE_VERIFY_HOURLY_LIMIT } from "@/lib/recap-plus-config"

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const

const restoreVerifySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(160),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter the 6-digit verification code"),
})

export async function POST(request: NextRequest) {
  const raw = await request.json().catch(() => null)
  const parsed = restoreVerifySchema.safeParse(raw)
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid email or verification code" },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  const cf = await getRuntimeCloudflareContext()
  if (!cf.db) {
    return Response.json(
      { error: "Email pass restoration is unavailable in this local environment." },
      { status: 503, headers: NO_STORE_HEADERS },
    )
  }

  const ipHash = (await sha256Hex(`restore-verify:${getClientIp(request.headers)}`)).slice(0, 24)
  const ipLimit = await consumeRateLimit(cf.db, {
    bucketKey: `restore_verify_1h:${ipHash}`,
    limit: RESTORE_VERIFY_HOURLY_LIMIT,
    windowSeconds: 3600,
  })
  if (!ipLimit.allowed) {
    return Response.json(
      { error: "Too many verification attempts. Please wait a bit and try again." },
      { status: 429, headers: NO_STORE_HEADERS },
    )
  }

  const email = normalizeEmail(parsed.data.email)
  const codeHash = await sha256Hex(`restore-code:${email}:${parsed.data.code}:${getSigningSecret()}`)
  const outcome = await verifyStoredRestoreCode(cf.db, { email, codeHash })

  if (outcome === "expired") {
    return Response.json(
      { error: "This verification code has expired. Please request a new 6-digit code." },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }
  if (outcome === "locked") {
    return Response.json(
      { error: "Too many incorrect attempts. Please request a new 6-digit code." },
      { status: 429, headers: NO_STORE_HEADERS },
    )
  }
  if (outcome !== "ok") {
    return Response.json(
      { error: "Invalid verification code. Check your inbox and try again." },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  const activePass = await findActivePassByEmail(cf.db, email)
  if (!activePass) {
    return Response.json(
      { error: "No active Recap Plus pass was found for this email." },
      { status: 404, headers: NO_STORE_HEADERS },
    )
  }

  const token = await signPlusToken({
    sid: activePass.order_no,
    email: activePass.email,
    expiresAt: activePass.expires_at ?? undefined,
  })

  return Response.json(
    {
      unlocked: true,
      token,
      orderNo: activePass.order_no,
      email: maskEmail(activePass.email),
      expiresAt: activePass.expires_at,
    },
    { headers: NO_STORE_HEADERS },
  )
}
