-- Phase 1 Social Viral Storage:
-- 1. Opt-in redacted share snapshots (/s/[slug]) with 30-day TTL & one-click delete
-- 2. Anonymous numeric percentile histogram buckets (zero PII, zero titles)
-- 3. Public creator/artist avatar metadata cache (30-day TTL)

CREATE TABLE IF NOT EXISTS shared_snapshots (
  slug TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'orbit',
  platform TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  delete_token_hash TEXT NOT NULL,
  view_count INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shared_snapshots_expires
  ON shared_snapshots (expires_at);

CREATE TABLE IF NOT EXISTS percentile_buckets (
  metric_key TEXT NOT NULL,
  bucket INTEGER NOT NULL,
  sample_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (metric_key, bucket)
);

CREATE TABLE IF NOT EXISTS meta_avatar_cache (
  cache_key TEXT PRIMARY KEY,
  avatar_url TEXT,
  handle TEXT,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_meta_avatar_cache_updated
  ON meta_avatar_cache (updated_at);
