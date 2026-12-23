-- Bit Bytes Isolated CTF Platform Schema (Separate D1 database: bytesbit-ctf-db)
-- NEVER share this database with the team vault database (bytesbit-vault-db).

CREATE TABLE IF NOT EXISTS competitions (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  format TEXT NOT NULL DEFAULT 'jeopardy' CHECK (format IN ('jeopardy', 'boot2root', 'ad', 'koth', 'dfir')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'upcoming', 'live', 'ended')),
  starts_at TEXT,
  ends_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ctf_teams (
  id TEXT PRIMARY KEY,
  competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (competition_id, name)
);

CREATE TABLE IF NOT EXISTS ctf_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'organizer')),
  team_id TEXT REFERENCES ctf_teams(id),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS challenges (
  id TEXT PRIMARY KEY,
  competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('web', 'crypto', 'pwn', 'rev', 'forensics', 'osint', 'misc')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard', 'insane')),
  points INTEGER NOT NULL CHECK (points >= 0),
  description_md TEXT NOT NULL DEFAULT '',
  flag_hash TEXT NOT NULL, -- Store SHA-256 hash ONLY — never expose via public queries
  is_published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (competition_id, slug)
);

CREATE TABLE IF NOT EXISTS hints (
  id TEXT PRIMARY KEY,
  challenge_id TEXT NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  cost INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  competition_id TEXT NOT NULL,
  challenge_id TEXT NOT NULL,
  team_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  is_correct INTEGER NOT NULL,
  submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS solves (
  id TEXT PRIMARY KEY,
  competition_id TEXT NOT NULL,
  challenge_id TEXT NOT NULL,
  team_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  points_awarded INTEGER NOT NULL,
  solved_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (competition_id, team_id, challenge_id)
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_challenges_comp ON challenges(competition_id, is_published, category);
CREATE INDEX IF NOT EXISTS idx_solves_comp_team ON solves(competition_id, team_id);
CREATE INDEX IF NOT EXISTS idx_submissions_comp ON submissions(competition_id, team_id, challenge_id);
