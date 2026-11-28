// One SQLite file for accounts (Better Auth's tables) and reading progress.
// Node's built-in driver (node:sqlite): nothing native to compile, nothing to install.
// In Docker the file lives in a volume (/app/data), see docker-compose.yml.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// turbopackIgnore: a path built at runtime would otherwise make the bundler trace the whole repo.
const path = process.env.DATABASE_PATH ?? join(/* turbopackIgnore: true */ process.cwd(), "data", "fde-academy.db");

const globalForDb = globalThis as unknown as { fdeDb?: DatabaseSync };

function open(): DatabaseSync {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");
  db.exec(`CREATE TABLE IF NOT EXISTS progress (
    user_id    TEXT NOT NULL,
    key        TEXT NOT NULL,          -- flow:<slug>  or  sec:<slug>:<sectionId>
    value      TEXT NOT NULL,          -- highest step index, or "1" for a finished section
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, key)
  )`);
  return db;
}

/** Shared across hot reloads in development, one per server process in production. */
export const db: DatabaseSync = globalForDb.fdeDb ?? (globalForDb.fdeDb = open());
