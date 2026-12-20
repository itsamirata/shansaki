-- Cloudflare D1 schema for deduplicated Eitaa welcome-message delivery.
-- Stores ONLY SHA-256 hashes of user IDs (no raw user IDs or personal data).
CREATE TABLE IF NOT EXISTS welcome_messages (
  user_hash TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent')),
  claim_id TEXT,
  claimed_at INTEGER NOT NULL,
  sent_at INTEGER,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_welcome_messages_status_claimed_at
  ON welcome_messages (status, claimed_at);
