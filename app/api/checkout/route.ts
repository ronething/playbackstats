import type { NextRequest } from "next/server"
import { z } from "zod"

import { createRecapPlusCheckoutSession, RECAP_PLUS_AMOUNT_CENTS } from "@/lib/anyway-server"
import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { notifyFeishuOrderEvent } from "@/lib/feishu-notify"
import { consumeRateLimit, createPendingPass, getClientIp, normalizeEmail } from "@/lib/plus-db"
import { sha256Hex } from "@/lib/plus-token"
import { CHECKOUT_CREATE_HOURLY_LIMIT } from "@/lib/recap-plus-config"

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const

const checkoutBodySchema = z.object({
  platform: z.enum(["youtube", "spotify"]).default("youtube"),
  returnPath: z.string().max(200).default("/dashboard"),
  email: z
    .union([
      z.literal(""),
      z.string().trim().email("Please enter a valid email address").max(160),
    ])
    .optional()
    .default(""),
  locale: z.string().max(10).default("en"),
})

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json().catch(() => ({}))
    const parsed = checkoutBodySchema.safeParse(raw)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid checkout request"
      return Response.json({ error: firstIssue }, { status: 400, headers: NO_STORE_HEADERS })
    }

    const cf = await getRuntimeCloudflareContext()
    const ipHash = (await sha256Hex(`checkout-create:${getClientIp(request.headers)}`)).slice(0, 24)
    const ipLimit = await consumeRateLimit(cf.db, {
      bucketKey: `checkout_create_1h:${ipHash}`,
      limit: CHECKOUT_CREATE_HOURLY_LIMIT,
      windowSeconds: 3600,
    })
    if (!ipLimit.allowed) {
      return Response.json(
        { error: "Too many checkout attempts. Please wait a bit and try again." },
        { status: 429, headers: NO_STORE_HEADERS },
      )
    }

    const email = parsed.data.email ? normalizeEmail(parsed.data.email) : ""
    const origin = request.nextUrl.origin
    const { session, orderNo, usesHttpsRedirect } = await createRecapPlusCheckoutSession({
      origin,
      returnPath: parsed.data.returnPath,
      platform: parsed.data.platform,
      email: email || undefined,
    })

    const amount = session.amount ?? RECAP_PLUS_AMOUNT_CENTS
    const currency = session.currency ?? "USD"

    await createPendingPass(cf.db, {
      orderNo,
      sessionId: session.id,
      email,
      platform: parsed.data.platform,
      locale: parsed.data.locale,
      amountCents: amount,
      currency,
    })

    if (cf.feishuWebhookUrl) {
      cf.waitUntil(
        notifyFeishuOrderEvent(cf.feishuWebhookUrl, {
          type: "order_created",
          orderNo,
          sessionId: session.id,
          email: email || "收银台填写",
          platform: parsed.data.platform,
          amountCents: amount,
          currency,
        }),
      )
    }

    return Response.json(
      {
        sessionId: session.id,
        orderNo,
        checkoutUrl: session.url,
        amount,
        currency,
        mode: usesHttpsRedirect ? "redirect" : "popup",
      },
      { headers: NO_STORE_HEADERS },
    )
  } catch (error) {
    console.error("[checkout create failed]", error)
    return Response.json(
      { error: "Could not start checkout right now. Please try again shortly." },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}
