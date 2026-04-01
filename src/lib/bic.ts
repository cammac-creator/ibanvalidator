import Database from 'better-sqlite3';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH ?? resolve(__dirname, '../../data/bic.sqlite');

let db: Database.Database | null = null;

function getDB(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH, { readonly: true });
  }
  return db;
}

export interface BICResult {
  code: string;
  bank_name: string | null;
  city: string | null;
}

const lookupStmt = new Map<string, Database.Statement>();

function getStatement(): Database.Statement {
  const database = getDB();
  let stmt = lookupStmt.get('lookup');
  if (!stmt) {
    stmt = database.prepare(
      'SELECT bic, bank_name, city FROM bic_entries WHERE country_code = ? AND bank_code = ? LIMIT 1'
    );
    lookupStmt.set('lookup', stmt);
  }
  return stmt;
}

export function lookupBIC(countryCode: string, bankCode: string): BICResult | null {
  try {
    const row = getStatement().get(countryCode, bankCode) as {
      bic: string;
      bank_name: string | null;
      city: string | null;
    } | undefined;

    if (!row) return null;

    return {
      code: row.bic,
      bank_name: row.bank_name,
      city: row.city,
    };
  } catch {
    return null;
  }
}

export function closeBICDB(): void {
  if (db) {
    db.close();
    db = null;
    lookupStmt.clear();
  }
}
