-- Bit Bytes Security & Deletion-Aware Snapshot Migration (D1 / SQLite)

-- 1. Account session revocation & password algorithm metadata
ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN hash_algo TEXT NOT NULL DEFAULT 'pbkdf2-sha256';
ALTER TABLE users ADD COLUMN updated_at TEXT;

-- 2. Track snapshot membership on notes_meta
ALTER TABLE notes_meta ADD COLUMN snapshot_id TEXT;
CREATE INDEX IF NOT EXISTS idx_notes_snapshot ON notes_meta(snapshot_id);

-- 3. Snapshot registry for atomic deletion-aware sync
CREATE TABLE IF NOT EXISTS vault_snapshots (
  id TEXT PRIMARY KEY,
  state TEXT NOT NULL CHECK (state IN ('staging', 'active', 'superseded', 'failed')),
  expected_count INTEGER NOT NULL DEFAULT 0,
  uploaded_count INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'obsidian',
  manifest_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT
);

-- 4. Pointer table storing active snapshot id (atomic single-row swap)
CREATE TABLE IF NOT EXISTS vault_state (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 5. Seed initial active snapshot marker if not present
INSERT OR IGNORE INTO vault_state (key, value) VALUES ('active_snapshot_id', '');
