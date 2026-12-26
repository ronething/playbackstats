import type { OrderAttribution } from "@/lib/attribution"
import type { RuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { notifyFeishuOrderEvent } from "@/lib/feishu-notify"
import {
  claimFeishuPaidNotify,
  claimReceiptEmailSend,
  markPassPaid,
  normalizeEmail,
  type PlusPassRecord,
} from "@/lib/plus-db"
import { sendPassReceiptEmail } from "@/lib/plus-email"
import { RECAP_PLUS_DURATION_SECONDS } from "@/lib/recap-plus-config"

export interface FulfillPaidPassInput {
  orderNo?: string
  sessionId?: string
  anywayOrderId?: string | null
  email?: string | null
  platform?: string
  amountCents?: number
  currency?: string
  attribution?: OrderAttribution | null
  source: "webhook" | "verify"
}

export interface FulfillPaidPassResult {
  refunded: boolean
  pass: PlusPassRecord | null
  orderNo: string
  email: string
  expiresAt: number
}

export async function fulfillPaidPass(
  cf: RuntimeCloudflareContext,
  input: FulfillPaidPassInput,
): Promise<FulfillPaidPassResult> {
  const pass = await markPassPaid(cf.db, {
    orderNo: input.orderNo,
    sessionId: input.sessionId,
    anywayOrderId: input.anywayOrderId,
    email: input.email,
    platform: input.platform,
    amountCents: input.amountCents,
    currency: input.currency,
    attribution: input.attribution,
  })

  const fallbackOrderNo = input.orderNo || input.sessionId || input.anywayOrderId || "unknown"
  const orderNo = pass?.order_no || fallbackOrderNo
  const email = pass?.email || (input.email ? normalizeEmail(input.email) : "")
  const platform = pass?.platform || input.platform || "youtube"
  const expiresAt = pass?.expires_at ?? Math.floor(Date.now() / 1000) + RECAP_PLUS_DURATION_SECONDS

  if (pass?.status === "refunded") {
    return { refunded: true, pass, orderNo, email, expiresAt }
  }

  if (cf.db && pass) {
    if (email && cf.email) {
      const shouldSendEmail = await claimReceiptEmailSend(cf.db, pass.order_no)
      if (shouldSendEmail) {
        cf.waitUntil(
          sendPassReceiptEmail(cf.email, {
            to: email,
            orderNo: pass.order_no,
            expiresAt: pass.expires_at,
          }).catch(async (err) => {
            console.error("[receipt email failed]", err)
            await cf.db
              ?.prepare(`UPDATE plus_passes SET receipt_email_sent_at = NULL WHERE order_no = ?`)
              .bind(pass.order_no)
              .run()
          }),
        )
      }
    }

    if (cf.feishuWebhookUrl) {
      const shouldNotifyFeishu = await claimFeishuPaidNotify(cf.db, pass.order_no)
      if (shouldNotifyFeishu) {
        cf.waitUntil(
          notifyFeishuOrderEvent(cf.feishuWebhookUrl, {
            type: "order_paid",
            orderNo: pass.order_no,
            anywayOrderId: pass.anyway_order_id ?? input.anywayOrderId,
            email,
            platform,
            amountCents: pass.amount_cents ?? input.amountCents,
            currency: pass.currency ?? input.currency,
            firstSource: pass.utm_source ?? input.attribution?.first_source,
            firstMedium: pass.utm_medium ?? input.attribution?.first_medium,
            firstCampaign: pass.utm_campaign ?? input.attribution?.first_campaign,
            firstEntryPath: pass.first_entry_path ?? input.attribution?.first_entry_path,
            source: input.source,
          }),
        )
      }
    }
  } else if (!cf.db && cf.feishuWebhookUrl && input.source === "webhook") {
    cf.waitUntil(
      notifyFeishuOrderEvent(cf.feishuWebhookUrl, {
        type: "order_paid",
        orderNo,
        anywayOrderId: input.anywayOrderId,
        email,
        platform,
        amountCents: input.amountCents,
        currency: input.currency,
        firstSource: input.attribution?.first_source,
        firstMedium: input.attribution?.first_medium,
        firstCampaign: input.attribution?.first_campaign,
        firstEntryPath: input.attribution?.first_entry_path,
        source: input.source,
      }),
    )
  }

  return { refunded: false, pass, orderNo, email, expiresAt }
}
