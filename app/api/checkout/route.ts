import type { NextRequest } from "next/server"
import { z } from "zod"

import { createRecapPlusCheckoutSession, RECAP_PLUS_AMOUNT_CENTS } from "@/lib/anyway-server"
import {
  mergeOrderAttribution,
  normalizeEntryPath,
  ORDER_ATTR_COOKIE_NAME,
  parseOrderAttrCookie,
  sanitizeOrderAttribution,
  type OrderAttribution,
} from "@/lib/attribution"
import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { notifyFeishuOrderEvent } from "@/lib/feishu-notify"
import { consumeRateLimit, createPendingPass, getClientIp, normalizeEmail } from "@/lib/plus-db"
import { sha256Hex } from "@/lib/plus-token"
import { CHECKOUT_CREATE_HOURLY_LIMIT, RECAP_PLUS_CURRENCY } from "@/lib/recap-plus-config"
import { createWaffoRecapPlusCheckoutSession } from "@/lib/waffo-server"

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const

const checkoutBodySchema = z.object({
  platform: z.enum(["youtube", "spotify", "youtube-music", "tiktok", "apple-music", "netflix"]).default("youtube"),
  returnPath: z.string().max(200).default("/dashboard"),
  email: z
    .union([
      z.literal(""),
      z.string().trim().email("Please enter a valid email address").max(160),
    ])
    .optional()
    .default(""),
  locale: z.string().max(10).default("en"),
  attribution: z.unknown().optional(),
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
    const isWaffo = cf.paymentProvider === "waffo"
    const isConfigured = isWaffo
      ? Boolean(cf.waffoMerchantId && cf.waffoPrivateKey)
      : Boolean(cf.anywayApiKey)

    if (!isConfigured) {
      return Response.json(
        { error: "Checkout is being finalized. Please try again in a few minutes." },
        { status: 503, headers: NO_STORE_HEADERS },
      )
    }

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
    const cookieAttr = parseOrderAttrCookie(request.cookies.get(ORDER_ATTR_COOKIE_NAME)?.value)
    const bodyAttr = sanitizeOrderAttribution(parsed.data.attribution)
    const attribution: OrderAttribution = mergeOrderAttribution(cookieAttr, bodyAttr) ?? {
      first_source: "direct",
      first_medium: "direct",
      first_entry_path: normalizeEntryPath(parsed.data.returnPath),
    }

    let sessionId: string
    let checkoutUrl: string
    let orderNo: string
    let amount: number
    let currency: string
    let usesHttpsRedirect: boolean

    if (isWaffo) {
      const created = await createWaffoRecapPlusCheckoutSession(
        {
          origin,
          returnPath: parsed.data.returnPath,
          platform: parsed.data.platform,
          locale: parsed.data.locale,
          email: email || undefined,
          attribution,
        },
        {
          merchantId: cf.waffoMerchantId,
          privateKey: cf.waffoPrivateKey,
          storeId: cf.waffoStoreId,
          environment: cf.waffoEnvironment,
          plusProductId: cf.waffoPlusProductId,
          apiBaseUrl: cf.waffoApiBaseUrl,
        },
      )
      sessionId = created.sessionId
      checkoutUrl = created.checkoutUrl
      orderNo = created.orderNo
      amount = created.amountCents
      currency = created.currency
      usesHttpsRedirect = created.usesHttpsRedirect
    } else {
      const created = await createRecapPlusCheckoutSession(
        {
          origin,
          returnPath: parsed.data.returnPath,
          platform: parsed.data.platform,
          email: email || undefined,
          attribution,
        },
        {
          apiKey: cf.anywayApiKey,
          apiBaseUrl: cf.anywayApiBaseUrl,
        },
      )
      sessionId = created.session.id
      checkoutUrl = created.session.url!
      orderNo = created.orderNo
      amount = created.session.amount ?? RECAP_PLUS_AMOUNT_CENTS
      currency = created.session.currency ?? RECAP_PLUS_CURRENCY
      usesHttpsRedirect = created.usesHttpsRedirect
    }

    await createPendingPass(cf.db, {
      orderNo,
      sessionId,
      email,
      platform: parsed.data.platform,
      locale: parsed.data.locale,
      amountCents: amount,
      currency,
      attribution,
    })

    if (cf.feishuWebhookUrl) {
      cf.waitUntil(
        notifyFeishuOrderEvent(cf.feishuWebhookUrl, {
          type: "order_created",
          orderNo,
          sessionId,
          email: email || "收银台填写",
          platform: parsed.data.platform,
          amountCents: amount,
          currency,
          firstSource: attribution.first_source,
          firstMedium: attribution.first_medium,
          firstCampaign: attribution.first_campaign,
          firstEntryPath: attribution.first_entry_path,
        }),
      )
    }

    return Response.json(
      {
        sessionId,
        orderNo,
        checkoutUrl,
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
