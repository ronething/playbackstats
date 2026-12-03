-- Recap Plus 1-Year Pass orders & email records
-- Stores payment/email restoration metadata only (never watch or listening history).

CREATE TABLE IF NOT EXISTS plus_passes (
  order_no TEXT PRIMARY KEY,
  session_id TEXT UNIQUE,
  anyway_order_id TEXT,
  email TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'youtube',
  locale TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'pending',
  amount_cents INTEGER NOT NULL DEFAULT 990,
  currency TEXT NOT NULL DEFAULT 'USD',
  paid_at INTEGER,
  expires_at INTEGER,
  receipt_email_sent_at INTEGER,
  feishu_paid_notified_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_plus_passes_email_status
  ON plus_passes (email, status, expires_at);

CREATE INDEX IF NOT EXISTS idx_plus_passes_session_id
  ON plus_passes (session_id);

CREATE TABLE IF NOT EXISTS plus_restore_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_plus_restore_codes_email_created
  ON plus_restore_codes (email, created_at DESC);

CREATE TABLE IF NOT EXISTS roast_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_roast_rate_limits_expires
  ON roast_rate_limits (expires_at);
