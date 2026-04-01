import Database from 'better-sqlite3';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '../..');
const DB_PATH = process.env.DB_PATH ?? resolve(PROJECT_ROOT, 'data/bic.sqlite');
const JSON_PATH = resolve(__dirname, 'bic_data.json');

// Ensure data directory exists
const dbDir = dirname(DB_PATH);
if (!existsSync(dbDir)) {
  mkdirSync(dbDir, { recursive: true });
}

console.log('Seeding BIC database...');
console.log(`  Source: ${JSON_PATH}`);
console.log(`  Target: ${DB_PATH}`);

const db = new Database(DB_PATH);

db.exec(`
  DROP TABLE IF EXISTS bic_entries;
  CREATE TABLE bic_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    country_code TEXT NOT NULL,
    bank_code TEXT NOT NULL,
    bic TEXT NOT NULL,
    bank_name TEXT,
    city TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_bic_lookup ON bic_entries (country_code, bank_code);
`);

const raw = readFileSync(JSON_PATH, 'utf-8');
const data: Record<string, unknown> = JSON.parse(raw);

const insert = db.prepare(
  'INSERT INTO bic_entries (country_code, bank_code, bic, bank_name, city) VALUES (?, ?, ?, ?, ?)'
);

const insertMany = db.transaction((entries: Array<[string, string, string, string | null, string | null]>) => {
  for (const entry of entries) {
    insert.run(...entry);
  }
});

const entries: Array<[string, string, string, string | null, string | null]> = [];

for (const [key, value] of Object.entries(data)) {
  // Format: "CC:bankCode" → { bic, bank_name?, city? }
  const colonIdx = key.indexOf(':');
  const countryCode = colonIdx > 0 ? key.substring(0, colonIdx) : key.substring(0, 2);
  const bankCode = colonIdx > 0 ? key.substring(colonIdx + 1) : key.substring(2);

  if (typeof value === 'string') {
    entries.push([countryCode, bankCode, value, null, null]);
  } else if (value && typeof value === 'object') {
    const obj = value as Record<string, string>;
    entries.push([countryCode, bankCode, obj.bic ?? '', obj.bank_name ?? null, obj.city ?? null]);
  }
}

insertMany(entries);

console.log(`  Inserted ${entries.length} BIC entries`);

// Show stats per country
const stats = db.prepare(
  'SELECT country_code, COUNT(*) as cnt FROM bic_entries GROUP BY country_code ORDER BY cnt DESC LIMIT 10'
).all() as Array<{ country_code: string; cnt: number }>;

console.log('\n  Top 10 countries by BIC count:');
for (const row of stats) {
  console.log(`    ${row.country_code}: ${row.cnt}`);
}

db.close();
console.log('\nDone!');
