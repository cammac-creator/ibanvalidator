import Database from 'better-sqlite3';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const STATS_PATH = process.env.STATS_DB_PATH ?? resolve(__dirname, '../../data/stats.sqlite');

let db: Database.Database | null = null;

function getDB(): Database.Database {
  if (!db) {
    db = new Database(STATS_PATH);
    db.exec(`
      CREATE TABLE IF NOT EXISTS validations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        country_code TEXT,
        valid INTEGER NOT NULL,
        has_bic INTEGER NOT NULL DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS daily_stats (
        date TEXT PRIMARY KEY,
        total INTEGER DEFAULT 0,
        valid_count INTEGER DEFAULT 0,
        revenue_usdc REAL DEFAULT 0
      );
    `);
  }
  return db;
}

const insertValidation = () => getDB().prepare(
  'INSERT INTO validations (country_code, valid, has_bic) VALUES (?, ?, ?)'
);

const upsertDaily = () => getDB().prepare(`
  INSERT INTO daily_stats (date, total, valid_count, revenue_usdc)
  VALUES (date('now'), 1, ?, ?)
  ON CONFLICT(date) DO UPDATE SET
    total = total + 1,
    valid_count = valid_count + excluded.valid_count,
    revenue_usdc = revenue_usdc + excluded.revenue_usdc
`);

export function recordValidation(countryCode: string | null, valid: boolean, hasBic: boolean, costUsdc: number) {
  try {
    insertValidation().run(countryCode, valid ? 1 : 0, hasBic ? 1 : 0);
    upsertDaily().run(valid ? 1 : 0, costUsdc);
  } catch {
    // Stats are non-critical — don't crash the API
  }
}

export function recordBatch(count: number, validCount: number, costUsdc: number) {
  try {
    upsertDaily().run(validCount, costUsdc);
  } catch {
    // Non-critical
  }
}

export interface StatsOverview {
  total_validations: number;
  valid_count: number;
  success_rate: number;
  total_revenue_usdc: number;
  top_countries: Array<{ country: string; count: number }>;
  last_7_days: Array<{ date: string; total: number; revenue: number }>;
}

export function getStats(): StatsOverview {
  const database = getDB();

  const totals = database.prepare(
    'SELECT COUNT(*) as total, SUM(valid) as valid_count FROM validations'
  ).get() as { total: number; valid_count: number };

  const revenue = database.prepare(
    'SELECT COALESCE(SUM(revenue_usdc), 0) as total FROM daily_stats'
  ).get() as { total: number };

  const topCountries = database.prepare(
    'SELECT country_code as country, COUNT(*) as count FROM validations WHERE country_code IS NOT NULL GROUP BY country_code ORDER BY count DESC LIMIT 10'
  ).all() as Array<{ country: string; count: number }>;

  const last7 = database.prepare(
    "SELECT date, total, revenue_usdc as revenue FROM daily_stats WHERE date >= date('now', '-7 days') ORDER BY date DESC"
  ).all() as Array<{ date: string; total: number; revenue: number }>;

  return {
    total_validations: totals.total,
    valid_count: totals.valid_count ?? 0,
    success_rate: totals.total > 0 ? Math.round(((totals.valid_count ?? 0) / totals.total) * 10000) / 100 : 0,
    total_revenue_usdc: Math.round(revenue.total * 1000000) / 1000000,
    top_countries: topCountries,
    last_7_days: last7,
  };
}
