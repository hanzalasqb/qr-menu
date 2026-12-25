import "server-only";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR ?? "data");

const store = globalThis as unknown as { __db?: DatabaseSync };

function db() {
  if (!store.__db) {
    fs.mkdirSync(path.join(DATA_DIR, "images"), { recursive: true });
    const conn = new DatabaseSync(path.join(DATA_DIR, "app.db"));
    conn.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL;");
    conn.exec(fs.readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), "db", "schema.sql"), "utf8"));
    store.__db = conn;
  }
  return store.__db;
}

// Rows are copied because React only passes plain objects to client components.
export function all<T>(sql: string, ...args: SQLInputValue[]): T[] {
  return db().prepare(sql).all(...args).map((row) => ({ ...row }) as T);
}
export function get<T>(sql: string, ...args: SQLInputValue[]): T | undefined {
  const row = db().prepare(sql).get(...args);
  return row ? ({ ...row } as T) : undefined;
}
export function run(sql: string, ...args: SQLInputValue[]) {
  const result = db().prepare(sql).run(...args);
  return { id: Number(result.lastInsertRowid), changes: Number(result.changes) };
}
export function transaction<T>(work: () => T): T {
  db().exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db().exec("COMMIT");
    return result;
  } catch (error) {
    db().exec("ROLLBACK");
    throw error;
  }
}