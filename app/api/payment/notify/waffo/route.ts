import type { NextRequest } from "next/server"
import { WebhookEventType } from "@waffo/pancake-ts"

import { isRecapPlusOrderTarget } from "@/lib/anyway-server"
import { sanitizeOrderAttribution } from "@/lib/attribution"
import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { notifyFeishuOrderEvent } from "@/lib/feishu-notify"
import { getPassByLookup, markPassRefunded } from "@/lib/plus-db"
import { fulfillPaidPass } from "@/lib/plus-fulfillment"
import {
  extractWaffoCustomerEmail,
  parseDisplayAmountToCents,
  verifyWaffoWebhookEvent,
  WaffoWebhookScopeError,
} from "@/lib/waffo-server"

function inferPlatformFromOrder(
  orderNo: string | undefined,
  metaPlatform: string | undefined,
): "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix" {
  const candidate = metaPlatform?.trim().toLowerCase()
  if (
    candidate === "youtube" ||
    candidate === "spotify" ||
    candidate === "youtube-music" ||
    candidate === "tiktok" ||
    candidate === "apple-music" ||
    candidate === "netflix"
  ) {
    return candidate
  }
  const normalizedOrder = orderNo?.toLowerCase() || ""
  if (normalizedOrder.startsWith("pbplus-youtube-music-")) return "youtube-music"
  if (normalizedOrder.startsWith("pbplus-apple-music-")) return "apple-music"
  if (normalizedOrder.startsWith("pbplus-netflix-")) return "netflix"
  if (normalizedOrder.startsWith("pbplus-tiktok-")) return "tiktok"
  if (normalizedOrder.startsWith("pbplus-spotify-")) return "spotify"
  return "youtube"
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text()
  const signature = request.headers.get("x-waffo-signature")?.trim()

  if (!rawBody || !signature) {
    return Response.json({ error: "Missing webhook signature" }, { status: 401 })
  }

  const cf = await getRuntimeCloudflareContext()
  let event
  try {
    event = verifyWaffoWebhookEvent(rawBody, signature, {
      environment: cf.waffoEnvironment,
      storeId: cf.waffoStoreId,
    })
  } catch (error) {
    if (error instanceof WaffoWebhookScopeError) {
      return Response.json({ error: error.message }, { status: 403 })
    }
    console.error("[waffo webhook signature invalid]", error)
    return Response.json({ error: "Invalid webhook signature" }, { status: 401 })
  }

  try {
    const data = event.data
    const orderNo = data?.orderMerchantExternalId?.trim() || data?.orderMetadata?.order_no?.trim()
    const providerOrderId = data?.orderId?.trim() || null
    const product = data?.orderMetadata?.product?.trim()
    const email = extractWaffoCustomerEmail(data)

    const existingPass = await getPassByLookup(cf.db, {
      orderNo,
      anywayOrderId: providerOrderId ?? undefined,
    })

    if (
      !isRecapPlusOrderTarget({
        orderNo,
        product,
        hasExistingPass: Boolean(existingPass),
      })
    ) {
      return Response.json({
        received: true,
        ignored: true,
        eventId: event.eventId,
        eventType: event.eventType,
        orderId: providerOrderId,
      })
    }

    const platform = existingPass?.platform || inferPlatformFromOrder(orderNo, data?.orderMetadata?.platform)
    const metaAttribution = sanitizeOrderAttribution(data?.orderMetadata)

    if (event.eventType === WebhookEventType.OrderCompleted) {
      const amountCents =
        parseDisplayAmountToCents(data?.chargedAmount) ??
        parseDisplayAmountToCents(data?.listPrice?.total) ??
        parseDisplayAmountToCents(data?.amount)

      await fulfillPaidPass(cf, {
        orderNo,
        anywayOrderId: providerOrderId,
        email: email || existingPass?.email || undefined,
        platform,
        amountCents,
        currency: data?.currency,
        attribution: metaAttribution,
        source: "webhook",
      })
    } else if (event.eventType === WebhookEventType.RefundSucceeded) {
      const refundedPass = await markPassRefunded(cf.db, {
        orderNo,
        anywayOrderId: providerOrderId ?? undefined,
      })
      if (cf.feishuWebhookUrl) {
        cf.waitUntil(
          notifyFeishuOrderEvent(cf.feishuWebhookUrl, {
            type: "order_refunded",
            orderNo: refundedPass?.order_no || orderNo || providerOrderId || "unknown",
            anywayOrderId: providerOrderId,
            email: refundedPass?.email || email || "",
            platform: refundedPass?.platform || platform,
            firstSource: refundedPass?.utm_source ?? metaAttribution?.first_source,
            firstMedium: refundedPass?.utm_medium ?? metaAttribution?.first_medium,
            firstCampaign: refundedPass?.utm_campaign ?? metaAttribution?.first_campaign,
            firstEntryPath: refundedPass?.first_entry_path ?? metaAttribution?.first_entry_path,
          }),
        )
      }
    }

    return Response.json({
      received: true,
      eventId: event.eventId,
      eventType: event.eventType,
      orderId: providerOrderId,
    })
  } catch (error) {
    console.error("[waffo webhook processing error]", error)
    return Response.json({ error: "Failed to process webhook event" }, { status: 500 })
  }
}
