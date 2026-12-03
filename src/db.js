'use strict';
/**
 * Embedded SQLite database using Node's built-in `node:sqlite` module
 * (no native compilation, no external service).
 *
 * The database file, schema and indexes are created automatically on first run.
 * All queries use prepared statements with bound parameters, so user input is
 * never concatenated into SQL.
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'halcyon.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS enquiries (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT    NOT NULL,
    email            TEXT    NOT NULL,
    phone            TEXT,
    destination      TEXT    NOT NULL,
    package          TEXT,
    travel_from      TEXT    NOT NULL,   -- ISO date, YYYY-MM-DD
    travel_to        TEXT    NOT NULL,   -- ISO date, YYYY-MM-DD
    flexible_dates   INTEGER NOT NULL DEFAULT 0,
    travellers       INTEGER NOT NULL DEFAULT 2,
    message          TEXT    NOT NULL,
    ip_hash          TEXT,               -- salted hash, used only for spam control
    created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries (created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_enquiries_email   ON enquiries (email);

  -- Small key/value table for generated secrets (admin password hash, form signing key).
  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const stmts = {
  insert: db.prepare(`
    INSERT INTO enquiries
      (name, email, phone, destination, package, travel_from, travel_to,
       flexible_dates, travellers, message, ip_hash)
    VALUES
      (:name, :email, :phone, :destination, :package, :travelFrom, :travelTo,
       :flexibleDates, :travellers, :message, :ipHash)
  `),
  recentDuplicate: db.prepare(`
    SELECT id FROM enquiries
    WHERE email = ? AND message = ? AND created_at >= ?
    LIMIT 1
  `),
  getSetting: db.prepare('SELECT value FROM settings WHERE key = ?'),
  setSetting: db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `),
};

/** Inserts a validated enquiry and returns its new id. */
function insertEnquiry(e) {
  const result = stmts.insert.run({
    name: e.name,
    email: e.email,
    phone: e.phone || null,
    destination: e.destination,
    package: e.package || null,
    travelFrom: e.travelFrom,
    travelTo: e.travelTo,
    flexibleDates: e.flexibleDates ? 1 : 0,
    travellers: e.travellers,
    message: e.message,
    ipHash: e.ipHash || null,
  });
  return Number(result.lastInsertRowid);
}

/** True if the same email sent the same message within the last `minutes`. */
function isRecentDuplicate(email, message, minutes = 10) {
  const since = new Date(Date.now() - minutes * 60_000).toISOString().slice(0, 19) + 'Z';
  return Boolean(stmts.recentDuplicate.get(email, message, since));
}

/** Escapes LIKE wildcards so a search term is matched literally. */
function likeEscape(term) {
  return term.replace(/[\\%_]/g, (c) => '\\' + c);
}

/**
 * Lists enquiries newest first, with optional free-text search across
 * name, email, destination and message.
 */
function listEnquiries({ search = '', limit = 25, offset = 0 } = {}) {
  const where = search
    ? `WHERE name LIKE :q ESCAPE '\\' OR email LIKE :q ESCAPE '\\'
         OR destination LIKE :q ESCAPE '\\' OR message LIKE :q ESCAPE '\\'`
    : '';
  const params = search ? { q: `%${likeEscape(search)}%` } : {};

  const rows = db
    .prepare(`SELECT * FROM enquiries ${where} ORDER BY created_at DESC, id DESC LIMIT :limit OFFSET :offset`)
    .all({ ...params, limit, offset });
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM enquiries ${where}`).get(params);
  return { rows, total: Number(total) };
}

/** Returns every enquiry (used for CSV export). */
function allEnquiries() {
  return db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC, id DESC').all();
}

function getSetting(key) {
  const row = stmts.getSetting.get(key);
  return row ? row.value : null;
}

function setSetting(key, value) {
  stmts.setSetting.run(key, value);
}

module.exports = {
  db,
  DB_PATH,
  insertEnquiry,
  isRecentDuplicate,
  listEnquiries,
  allEnquiries,
  getSetting,
  setSetting,
};
