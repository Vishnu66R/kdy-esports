CREATE TABLE IF NOT EXISTS tournaments (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  game TEXT NOT NULL,
  mode TEXT NOT NULL,
  map_name TEXT NOT NULL,
  max_teams INTEGER NOT NULL,
  players_per_team INTEGER NOT NULL DEFAULT 2,
  entry_fee TEXT NOT NULL DEFAULT 'Free (Trial)',
  prize_pool TEXT NOT NULL DEFAULT 'Test Event',
  rules_summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'closed', 'completed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_slug TEXT NOT NULL,
  reg_code TEXT NOT NULL UNIQUE,

  -- Team identity
  team_name TEXT NOT NULL COLLATE NOCASE,
  team_tag TEXT NOT NULL COLLATE NOCASE,

  -- IGL (Player 1) details
  igl_name TEXT NOT NULL,
  igl_ign TEXT NOT NULL,
  igl_uid TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  igl_discord TEXT,

  -- Teammate (Player 2) details
  player2_name TEXT,
  player2_ign TEXT NOT NULL,
  player2_uid TEXT NOT NULL,

  -- Optional substitute (matches rulebook: up to 1 sub)
  sub_ign TEXT,
  sub_uid TEXT,

  -- Ops & future paid-event fields
  status TEXT NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('pending', 'confirmed', 'rejected', 'disqualified', 'cancelled')),
  payment_utr TEXT,
  terms_accepted INTEGER NOT NULL DEFAULT 1
    CHECK (terms_accepted = 1),
  registered_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (tournament_slug) REFERENCES tournaments(slug),
  UNIQUE (tournament_slug, team_name),
  UNIQUE (tournament_slug, team_tag),
  UNIQUE (tournament_slug, phone_number),
  UNIQUE (tournament_slug, email),
  CHECK (igl_uid != player2_uid),
  CHECK (sub_uid IS NULL OR (sub_uid != igl_uid AND sub_uid != player2_uid))
);

CREATE INDEX IF NOT EXISTS idx_reg_tournament_id
  ON registrations(tournament_slug, id ASC);

CREATE INDEX IF NOT EXISTS idx_reg_igl_uid
  ON registrations(tournament_slug, igl_uid);

CREATE INDEX IF NOT EXISTS idx_reg_p2_uid
  ON registrations(tournament_slug, player2_uid);

CREATE INDEX IF NOT EXISTS idx_reg_sub_uid
  ON registrations(tournament_slug, sub_uid)
  WHERE sub_uid IS NOT NULL;

INSERT OR IGNORE INTO tournaments (
  slug, name, game, mode, map_name, max_teams, players_per_team,
  entry_fee, prize_pool, rules_summary, status
) VALUES (
  'kdy-admin-trial-cup',
  'KDY ADMIN TRIAL CUP',
  'PUBG Mobile',
  '2v2 Duo TDM (TPP)',
  'Warehouse',
  4,
  2,
  'Free (Admin Trial)',
  'Testing Only',
  'Trial tournament to test live registrations, 4-team cap enforcement, database writes, and real-time team list updates. 2 players per team (+1 optional sub), M416 only, Slide OFF.',
  'open'
);