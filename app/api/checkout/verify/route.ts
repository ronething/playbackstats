import type { NextRequest } from "next/server"

import {
  extractAnywayCustomerEmail,
  fetchAnywayCheckoutSession,
  findAnywayOrderByReference,
  isCheckoutSessionPaid,
  isOrderPaid,
  isRecapPlusOrderNo,
  isRecapPlusOrderTarget,
} from "@/lib/anyway-server"
import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { consumeRateLimit, getClientIp, getPassByLookup, maskEmail } from "@/lib/plus-db"
import { fulfillPaidPass } from "@/lib/plus-fulfillment"
import { sha256Hex, signPlusToken } from "@/lib/plus-token"
import { CHECKOUT_VERIFY_WINDOW_LIMIT } from "@/lib/recap-plus-config"

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const

function readMetadataString(metadata: Record<string, unknown> | null | undefined, key: string): string | undefined {
  const value = metadata?.[key]
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id")?.trim()
  const orderNo = request.nextUrl.searchParams.get("order_no")?.trim()

  if (!sessionId && !orderNo) {
    return Response.json({ error: "Missing session_id or order_no" }, { status: 400, headers: NO_STORE_HEADERS })
  }

  if (sessionId && !/^[A-Za-z0-9_-]{6,120}$/.test(sessionId)) {
    return Response.json({ error: "Invalid session_id" }, { status: 400, headers: NO_STORE_HEADERS })
  }

  if (orderNo && !isRecapPlusOrderNo(orderNo)) {
    return Response.json({ error: "Invalid order_no" }, { status: 400, headers: NO_STORE_HEADERS })
  }

  try {
    const cf = await getRuntimeCloudflareContext()
    const ipHash = (await sha256Hex(`checkout-verify:${getClientIp(request.headers)}`)).slice(0, 24)
    const ipLimit = await consumeRateLimit(cf.db, {
      bucketKey: `checkout_verify_10m:${ipHash}`,
      limit: CHECKOUT_VERIFY_WINDOW_LIMIT,
      windowSeconds: 600,
    })
    if (!ipLimit.allowed) {
      return Response.json(
        { error: "Too many verification checks. Please wait a moment and try again." },
        { status: 429, headers: NO_STORE_HEADERS },
      )
    }

    if (sessionId) {
      const session = await fetchAnywayCheckoutSession(sessionId)
      const sessionOrderNo =
        session.merchantReference || readMetadataString(session.metadata, "order_no")
      const product = readMetadataString(session.metadata, "product")
      const existingPass =
        !sessionOrderNo && !product
          ? await getPassByLookup(cf.db, {
              sessionId: session.id,
              anywayOrderId: session.orderId ?? undefined,
            })
          : null

      if (
        !isRecapPlusOrderTarget({
          orderNo: sessionOrderNo,
          product,
          hasExistingPass: Boolean(existingPass),
        }) ||
        (orderNo && sessionOrderNo && sessionOrderNo !== orderNo)
      ) {
        return Response.json(
          { error: "Checkout session not found" },
          { status: 404, headers: NO_STORE_HEADERS },
        )
      }

      const paid = isCheckoutSessionPaid(session)
      if (!paid) {
        return Response.json(
          {
            unlocked: false,
            sessionId: session.id,
            status: session.status,
          },
          { headers: NO_STORE_HEADERS },
        )
      }

      const resolvedOrderNo = sessionOrderNo || existingPass?.order_no || orderNo
      let resolvedEmail = extractAnywayCustomerEmail(session)
      if (!resolvedEmail && resolvedOrderNo) {
        const matchedOrder = await findAnywayOrderByReference(resolvedOrderNo).catch(() => null)
        resolvedEmail = extractAnywayCustomerEmail(matchedOrder)
      }

      const fulfilled = await fulfillPaidPass(cf, {
        orderNo: resolvedOrderNo,
        sessionId: session.id,
        anywayOrderId: session.orderId,
        email: resolvedEmail,
        platform: readMetadataString(session.metadata, "platform"),
        amountCents: session.amount,
        currency: session.currency,
        source: "verify",
      })

      if (fulfilled.refunded) {
        return Response.json(
          {
            unlocked: false,
            sessionId: session.id,
            status: "refunded",
          },
          { headers: NO_STORE_HEADERS },
        )
      }

      const token = await signPlusToken({
        sid: fulfilled.orderNo,
        email: fulfilled.email || undefined,
        expiresAt: fulfilled.expiresAt,
      })
      return Response.json(
        {
          unlocked: true,
          sessionId: session.id,
          orderNo: fulfilled.orderNo,
          status: session.status,
          orderId: session.orderId ?? null,
          email: fulfilled.email ? maskEmail(fulfilled.email) : null,
          expiresAt: fulfilled.expiresAt,
          token,
        },
        { headers: NO_STORE_HEADERS },
      )
    }

    const order = await findAnywayOrderByReference(orderNo!)
    if (!order || !isOrderPaid(order)) {
      return Response.json(
        {
          unlocked: false,
          orderNo,
          status: order?.status ?? "pending",
        },
        { headers: NO_STORE_HEADERS },
      )
    }

    const fulfilled = await fulfillPaidPass(cf, {
      orderNo: order.merchantReference || orderNo!,
      anywayOrderId: order.orderId ?? order.id ?? null,
      email: extractAnywayCustomerEmail(order),
      platform: readMetadataString(order.metadata, "platform"),
      amountCents: order.amountCents,
      currency: order.currency,
      source: "verify",
    })

    if (fulfilled.refunded) {
      return Response.json(
        {
          unlocked: false,
          orderNo: fulfilled.orderNo,
          status: "refunded",
        },
        { headers: NO_STORE_HEADERS },
      )
    }

    const token = await signPlusToken({
      sid: fulfilled.orderNo,
      email: fulfilled.email || undefined,
      expiresAt: fulfilled.expiresAt,
    })
    return Response.json(
      {
        unlocked: true,
        sessionId: fulfilled.orderNo,
        orderNo: fulfilled.orderNo,
        status: order.status ?? "PAID",
        orderId: order.orderId ?? order.id ?? null,
        email: fulfilled.email ? maskEmail(fulfilled.email) : null,
        expiresAt: fulfilled.expiresAt,
        token,
      },
      { headers: NO_STORE_HEADERS },
    )
  } catch (error) {
    console.error("[checkout verify failed]", error)
    return Response.json(
      { error: "Could not verify payment status right now. Please try again shortly." },
      { status: 502, headers: NO_STORE_HEADERS },
    )
  }
}
