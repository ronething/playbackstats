import type { OrderAttribution } from "./attribution.ts"
import type { D1DatabaseLike } from "./cloudflare-env.ts"
import {
  RECAP_PLUS_AMOUNT_CENTS,
  RECAP_PLUS_CURRENCY,
  RECAP_PLUS_DURATION_SECONDS,
  RESTORE_CODE_COOLDOWN_SECONDS,
  RESTORE_CODE_MAX_ATTEMPTS,
  RESTORE_CODE_TTL_SECONDS,
} from "./recap-plus-config.ts"

export interface PlusPassRecord {
  order_no: string
  session_id: string | null
  anyway_order_id: string | null
  email: string
  platform: string
  locale: string
  status: string
  amount_cents: number
  currency: string
  paid_at: number | null
  expires_at: number | null
  receipt_email_sent_at: number | null
  feishu_paid_notified_at: number | null
  utm_source?: string | null
  utm_medium?: string | null
  utm_campaign?: string | null
  first_entry_path?: string | null
  initial_referrer?: string | null
  created_at: number
  updated_at: number
}

interface RestoreCodeRecord {
  id: string
  email: string
  code_hash: string
  expires_at: number
  attempts: number
  used_at: number | null
  created_at: number
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function normalizeClientIp(rawIp: string): string {
  const ip = rawIp.trim().toLowerCase()
  if (!ip) return "local"
  if (ip.startsWith("::ffff:") && ip.includes(".")) {
    return ip.slice(7)
  }
  if (!ip.includes(":")) return ip

  // Collapse IPv6 to its /64 prefix so rotating interface IDs cannot bypass per-IP limits
  const [head, tail] = ip.split("::")
  const headParts = head ? head.split(":").filter(Boolean) : []
  const tailParts = tail ? tail.split(":").filter(Boolean) : []
  const missing = Math.max(0, 8 - headParts.length - tailParts.length)
  const full = [...headParts, ...Array<string>(missing).fill("0"), ...tailParts]
  if (full.length < 4) return ip
  return full
    .slice(0, 4)
    .map((part) => part.padStart(4, "0"))
    .join(":")
}

export function getClientIp(headers: Headers): string {
  const raw =
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  return normalizeClientIp(raw)
}

export function maskEmail(email: string): string {
  const normalized = normalizeEmail(email)
  const atIndex = normalized.indexOf("@")
  if (atIndex <= 0) return normalized
  const local = normalized.slice(0, atIndex)
  const domain = normalized.slice(atIndex + 1)
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2)
  return `${visible}***@${domain}`
}

const ATTRIBUTION_COLUMN_NAMES = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "first_entry_path",
  "initial_referrer",
] as const

const ensuredAttributionDbs = new WeakSet<D1DatabaseLike>()

function isMissingAttributionColumnError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /no such column|has no column named/i.test(message)
}

/**
 * Ensures `plus_passes` has first-touch attribution columns once per Worker isolate
 * so production checkouts never fail before manual `wrangler d1 migrations apply`.
 */
export async function ensurePlusPassAttributionColumns(db: D1DatabaseLike | null): Promise<void> {
  if (!db || ensuredAttributionDbs.has(db)) return
  let allReady = true
  for (const col of ATTRIBUTION_COLUMN_NAMES) {
    try {
      await db.prepare(`ALTER TABLE plus_passes ADD COLUMN ${col} TEXT`).run()
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      if (!/duplicate column/i.test(msg)) {
        allReady = false
      }
    }
  }
  if (allReady) {
    ensuredAttributionDbs.add(db)
  }
}

export async function createPendingPass(
  db: D1DatabaseLike | null,
  input: {
    orderNo: string
    sessionId: string
    email: string
    platform: "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"
    locale?: string
    amountCents?: number
    currency?: string
    attribution?: OrderAttribution | null
  },
): Promise<void> {
  if (!db) return
  const now = Math.floor(Date.now() / 1000)
  const email = normalizeEmail(input.email)
  const locale = input.locale || "en"
  const amountCents = input.amountCents ?? RECAP_PLUS_AMOUNT_CENTS
  const currency = input.currency ?? RECAP_PLUS_CURRENCY
  const attr = input.attribution

  await ensurePlusPassAttributionColumns(db)

  try {
    await db
      .prepare(
        `INSERT INTO plus_passes (
          order_no, session_id, email, platform, locale, status, amount_cents, currency,
          utm_source, utm_medium, utm_campaign, first_entry_path, initial_referrer,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(order_no) DO UPDATE SET
          session_id = COALESCE(excluded.session_id, plus_passes.session_id),
          email = excluded.email,
          utm_source = COALESCE(plus_passes.utm_source, excluded.utm_source),
          utm_medium = COALESCE(plus_passes.utm_medium, excluded.utm_medium),
          utm_campaign = COALESCE(plus_passes.utm_campaign, excluded.utm_campaign),
          first_entry_path = COALESCE(plus_passes.first_entry_path, excluded.first_entry_path),
          initial_referrer = COALESCE(plus_passes.initial_referrer, excluded.initial_referrer),
          updated_at = excluded.updated_at`,
      )
      .bind(
        input.orderNo,
        input.sessionId,
        email,
        input.platform,
        locale,
        amountCents,
        currency,
        attr?.first_source ?? null,
        attr?.first_medium ?? null,
        attr?.first_campaign ?? null,
        attr?.first_entry_path ?? null,
        attr?.first_referrer ?? null,
        now,
        now,
      )
      .run()
  } catch (error) {
    if (!isMissingAttributionColumnError(error)) {
      throw error
    }
    await db
      .prepare(
        `INSERT INTO plus_passes (
          order_no, session_id, email, platform, locale, status, amount_cents, currency, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
        ON CONFLICT(order_no) DO UPDATE SET
          session_id = COALESCE(excluded.session_id, plus_passes.session_id),
          email = excluded.email,
          updated_at = excluded.updated_at`,
      )
      .bind(input.orderNo, input.sessionId, email, input.platform, locale, amountCents, currency, now, now)
      .run()
  }
}

export async function getPassByLookup(
  db: D1DatabaseLike | null,
  lookup: { orderNo?: string; sessionId?: string; anywayOrderId?: string },
): Promise<PlusPassRecord | null> {
  if (!db) return null
  if (lookup.orderNo) {
    const row = await db
      .prepare(`SELECT * FROM plus_passes WHERE order_no = ? LIMIT 1`)
      .bind(lookup.orderNo)
      .first<PlusPassRecord>()
    if (row) return row
  }
  if (lookup.sessionId) {
    const row = await db
      .prepare(`SELECT * FROM plus_passes WHERE session_id = ? LIMIT 1`)
      .bind(lookup.sessionId)
      .first<PlusPassRecord>()
    if (row) return row
  }
  if (lookup.anywayOrderId) {
    const row = await db
      .prepare(`SELECT * FROM plus_passes WHERE anyway_order_id = ? LIMIT 1`)
      .bind(lookup.anywayOrderId)
      .first<PlusPassRecord>()
    if (row) return row
  }
  return null
}

export async function markPassPaid(
  db: D1DatabaseLike | null,
  input: {
    orderNo?: string
    sessionId?: string
    anywayOrderId?: string | null
    email?: string | null
    platform?: string
    amountCents?: number
    currency?: string
    attribution?: OrderAttribution | null
  },
): Promise<PlusPassRecord | null> {
  if (!db) return null
  await ensurePlusPassAttributionColumns(db)
  const now = Math.floor(Date.now() / 1000)
  const attr = input.attribution
  const existing = await getPassByLookup(db, {
    orderNo: input.orderNo,
    sessionId: input.sessionId,
    anywayOrderId: input.anywayOrderId ?? undefined,
  })

  if (existing) {
    if (existing.status === "refunded") {
      return existing
    }
    const paidAt = existing.paid_at ?? now
    const expiresAt = existing.expires_at ?? paidAt + RECAP_PLUS_DURATION_SECONDS
    const resolvedEmail = existing.email || (input.email ? normalizeEmail(input.email) : "")
    try {
      await db
        .prepare(
          `UPDATE plus_passes
           SET status = 'paid',
               session_id = COALESCE(session_id, ?),
               anyway_order_id = COALESCE(?, anyway_order_id),
               email = CASE WHEN email = '' THEN ? ELSE email END,
               utm_source = COALESCE(utm_source, ?),
               utm_medium = COALESCE(utm_medium, ?),
               utm_campaign = COALESCE(utm_campaign, ?),
               first_entry_path = COALESCE(first_entry_path, ?),
               initial_referrer = COALESCE(initial_referrer, ?),
               paid_at = ?,
               expires_at = ?,
               updated_at = ?
           WHERE order_no = ?`,
        )
        .bind(
          input.sessionId ?? null,
          input.anywayOrderId ?? null,
          resolvedEmail,
          attr?.first_source ?? null,
          attr?.first_medium ?? null,
          attr?.first_campaign ?? null,
          attr?.first_entry_path ?? null,
          attr?.first_referrer ?? null,
          paidAt,
          expiresAt,
          now,
          existing.order_no,
        )
        .run()
    } catch (error) {
      if (!isMissingAttributionColumnError(error)) {
        throw error
      }
      await db
        .prepare(
          `UPDATE plus_passes
           SET status = 'paid',
               session_id = COALESCE(session_id, ?),
               anyway_order_id = COALESCE(?, anyway_order_id),
               email = CASE WHEN email = '' THEN ? ELSE email END,
               paid_at = ?,
               expires_at = ?,
               updated_at = ?
           WHERE order_no = ?`,
        )
        .bind(
          input.sessionId ?? null,
          input.anywayOrderId ?? null,
          resolvedEmail,
          paidAt,
          expiresAt,
          now,
          existing.order_no,
        )
        .run()
    }

    return getPassByLookup(db, { orderNo: existing.order_no })
  }

  const orderNo = input.orderNo || input.sessionId || input.anywayOrderId
  if (!orderNo) return null
  const expiresAt = now + RECAP_PLUS_DURATION_SECONDS
  const email = input.email ? normalizeEmail(input.email) : ""
  const platform = input.platform || "youtube"
  const amountCents = input.amountCents ?? RECAP_PLUS_AMOUNT_CENTS
  const currency = input.currency ?? RECAP_PLUS_CURRENCY

  try {
    await db
      .prepare(
        `INSERT INTO plus_passes (
          order_no, session_id, anyway_order_id, email, platform, locale, status,
          amount_cents, currency,
          utm_source, utm_medium, utm_campaign, first_entry_path, initial_referrer,
          paid_at, expires_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'en', 'paid', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        orderNo,
        input.sessionId ?? null,
        input.anywayOrderId ?? null,
        email,
        platform,
        amountCents,
        currency,
        attr?.first_source ?? null,
        attr?.first_medium ?? null,
        attr?.first_campaign ?? null,
        attr?.first_entry_path ?? null,
        attr?.first_referrer ?? null,
        now,
        expiresAt,
        now,
        now,
      )
      .run()
  } catch (error) {
    if (!isMissingAttributionColumnError(error)) {
      throw error
    }
    await db
      .prepare(
        `INSERT INTO plus_passes (
          order_no, session_id, anyway_order_id, email, platform, locale, status,
          amount_cents, currency, paid_at, expires_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'en', 'paid', ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        orderNo,
        input.sessionId ?? null,
        input.anywayOrderId ?? null,
        email,
        platform,
        amountCents,
        currency,
        now,
        expiresAt,
        now,
        now,
      )
      .run()
  }

  return getPassByLookup(db, { orderNo })
}

export async function markPassRefunded(
  db: D1DatabaseLike | null,
  lookup: { orderNo?: string; sessionId?: string; anywayOrderId?: string },
): Promise<PlusPassRecord | null> {
  if (!db) return null
  const existing = await getPassByLookup(db, lookup)
  if (!existing) return null
  const now = Math.floor(Date.now() / 1000)
  await db
    .prepare(`UPDATE plus_passes SET status = 'refunded', updated_at = ? WHERE order_no = ?`)
    .bind(now, existing.order_no)
    .run()
  return { ...existing, status: "refunded", updated_at: now }
}

export async function claimReceiptEmailSend(db: D1DatabaseLike | null, orderNo: string): Promise<boolean> {
  if (!db) return false
  const now = Math.floor(Date.now() / 1000)
  const result = await db
    .prepare(
      `UPDATE plus_passes
       SET receipt_email_sent_at = ?, updated_at = ?
       WHERE order_no = ? AND status = 'paid' AND receipt_email_sent_at IS NULL`,
    )
    .bind(now, now, orderNo)
    .run()
  return (result.meta?.changes ?? 0) > 0
}

export async function claimFeishuPaidNotify(db: D1DatabaseLike | null, orderNo: string): Promise<boolean> {
  if (!db) return false
  const now = Math.floor(Date.now() / 1000)
  const result = await db
    .prepare(
      `UPDATE plus_passes
       SET feishu_paid_notified_at = ?, updated_at = ?
       WHERE order_no = ? AND status = 'paid' AND feishu_paid_notified_at IS NULL`,
    )
    .bind(now, now, orderNo)
    .run()
  return (result.meta?.changes ?? 0) > 0
}

export async function findActivePassByEmail(
  db: D1DatabaseLike | null,
  email: string,
): Promise<PlusPassRecord | null> {
  if (!db) return null
  const now = Math.floor(Date.now() / 1000)
  return db
    .prepare(
      `SELECT * FROM plus_passes
       WHERE email = ? AND status = 'paid' AND (expires_at IS NULL OR expires_at > ?)
       ORDER BY expires_at DESC, paid_at DESC
       LIMIT 1`,
    )
    .bind(normalizeEmail(email), now)
    .first<PlusPassRecord>()
}

export async function isPassRevoked(db: D1DatabaseLike | null, sid: string): Promise<boolean> {
  if (!db || !sid) return false
  const pass = await getPassByLookup(db, { orderNo: sid, sessionId: sid, anywayOrderId: sid })
  if (!pass) return false
  if (pass.status === "refunded") return true
  const now = Math.floor(Date.now() / 1000)
  if (pass.expires_at && pass.expires_at < now) return true
  return false
}

export async function canSendRestoreCode(db: D1DatabaseLike | null, email: string): Promise<boolean> {
  if (!db) return false
  const now = Math.floor(Date.now() / 1000)
  const latest = await db
    .prepare(
      `SELECT created_at FROM plus_restore_codes
       WHERE email = ?
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .bind(normalizeEmail(email))
    .first<{ created_at: number }>()
  if (!latest) return true
  return now - latest.created_at >= RESTORE_CODE_COOLDOWN_SECONDS
}

export async function storeRestoreCode(
  db: D1DatabaseLike | null,
  input: { email: string; codeHash: string },
): Promise<void> {
  if (!db) return
  const now = Math.floor(Date.now() / 1000)
  const id = crypto.randomUUID()
  await db
    .prepare(
      `INSERT INTO plus_restore_codes (id, email, code_hash, expires_at, attempts, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`,
    )
    .bind(id, normalizeEmail(input.email), input.codeHash, now + RESTORE_CODE_TTL_SECONDS, now)
    .run()
}

export async function verifyStoredRestoreCode(
  db: D1DatabaseLike | null,
  input: { email: string; codeHash: string },
): Promise<"ok" | "invalid" | "expired" | "locked"> {
  if (!db) return "invalid"
  const now = Math.floor(Date.now() / 1000)
  const latest = await db
    .prepare(
      `SELECT id, expires_at, attempts FROM plus_restore_codes
       WHERE email = ? AND used_at IS NULL
       ORDER BY created_at DESC, rowid DESC
       LIMIT 1`,
    )
    .bind(normalizeEmail(input.email))
    .first<Pick<RestoreCodeRecord, "id" | "expires_at" | "attempts">>()

  if (!latest) return "invalid"
  if (latest.expires_at < now) return "expired"
  if (latest.attempts >= RESTORE_CODE_MAX_ATTEMPTS) return "locked"

  const updated = await db
    .prepare(
      `UPDATE plus_restore_codes
       SET attempts = attempts + 1,
           used_at = CASE WHEN code_hash = ? THEN ? ELSE used_at END
       WHERE id = ? AND used_at IS NULL AND attempts < ? AND expires_at >= ?
       RETURNING attempts, used_at`,
    )
    .bind(input.codeHash, now, latest.id, RESTORE_CODE_MAX_ATTEMPTS, now)
    .first<{ attempts: number; used_at: number | null }>()

  if (!updated) return "locked"
  if (updated.used_at !== null) return "ok"
  return updated.attempts >= RESTORE_CODE_MAX_ATTEMPTS ? "locked" : "invalid"
}

// Local dev fallback when D1 is unavailable (e.g. plain `next dev`)
const memoryRateBuckets = new Map<string, { count: number; expiresAt: number }>()

export async function consumeRateLimit(
  db: D1DatabaseLike | null,
  input: { bucketKey: string; limit: number; windowSeconds: number },
): Promise<{ allowed: boolean; count: number; remaining: number }> {
  const now = Math.floor(Date.now() / 1000)
  const nextExpiry = now + input.windowSeconds

  if (!db) {
    const existing = memoryRateBuckets.get(input.bucketKey)
    const count = !existing || existing.expiresAt <= now ? 1 : existing.count + 1
    const expiresAt = !existing || existing.expiresAt <= now ? nextExpiry : existing.expiresAt
    memoryRateBuckets.set(input.bucketKey, { count, expiresAt })
    return {
      allowed: count <= input.limit,
      count,
      remaining: Math.max(0, input.limit - count),
    }
  }

  const row = await db
    .prepare(
      `INSERT INTO roast_rate_limits (bucket_key, count, expires_at)
       VALUES (?, 1, ?)
       ON CONFLICT(bucket_key) DO UPDATE SET
         count = CASE WHEN roast_rate_limits.expires_at <= ? THEN 1 ELSE roast_rate_limits.count + 1 END,
         expires_at = CASE WHEN roast_rate_limits.expires_at <= ? THEN excluded.expires_at ELSE roast_rate_limits.expires_at END
       RETURNING count`,
    )
    .bind(input.bucketKey, nextExpiry, now, now)
    .first<{ count: number }>()

  const count = row?.count ?? 1
  return {
    allowed: count <= input.limit,
    count,
    remaining: Math.max(0, input.limit - count),
  }
}

export async function releaseRateLimit(
  db: D1DatabaseLike | null,
  bucketKey: string,
): Promise<void> {
  const now = Math.floor(Date.now() / 1000)

  if (!db) {
    const existing = memoryRateBuckets.get(bucketKey)
    if (existing && existing.expiresAt > now && existing.count > 0) {
      existing.count -= 1
    }
    return
  }

  await db
    .prepare(
      `UPDATE roast_rate_limits
       SET count = MAX(0, count - 1)
       WHERE bucket_key = ? AND expires_at > ?`,
    )
    .bind(bucketKey, now)
    .run()
}
