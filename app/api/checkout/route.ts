import type { NextRequest } from "next/server"
import { z } from "zod"

import { createRecapPlusCheckoutSession, RECAP_PLUS_AMOUNT_CENTS } from "@/lib/anyway-server"
import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { notifyFeishuOrderEvent } from "@/lib/feishu-notify"
import { createPendingPass, normalizeEmail } from "@/lib/plus-db"

const checkoutBodySchema = z.object({
  platform: z.enum(["youtube", "spotify"]).default("youtube"),
  returnPath: z.string().max(200).default("/dashboard"),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  locale: z.string().max(10).default("en"),
})

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json().catch(() => ({}))
    const parsed = checkoutBodySchema.safeParse(raw)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid checkout request"
      return Response.json({ error: firstIssue }, { status: 400 })
    }

    const email = normalizeEmail(parsed.data.email)
    const origin = request.nextUrl.origin
    const { session, orderNo, usesHttpsRedirect } = await createRecapPlusCheckoutSession({
      origin,
      returnPath: parsed.data.returnPath,
      platform: parsed.data.platform,
      email,
    })

    const cf = await getRuntimeCloudflareContext()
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
          email,
          platform: parsed.data.platform,
          amountCents: amount,
          currency,
        }),
      )
    }

    return Response.json({
      sessionId: session.id,
      orderNo,
      checkoutUrl: session.url,
      amount,
      currency,
      mode: usesHttpsRedirect ? "redirect" : "popup",
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start checkout"
    return Response.json({ error: message }, { status: 500 })
  }
}
