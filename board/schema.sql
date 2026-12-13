-- The sticky-note board's table in Cloudflare D1 (SQLite). Safe to run again.
-- npx wrangler d1 execute portfolio-board --remote --file schema.sql
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 280),
  name TEXT CHECK (name IS NULL OR length(name) BETWEEN 1 AND 40),
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS notes_created_at ON notes (created_at);
