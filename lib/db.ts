import "server-only";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { SCHEMA } from "./schema";

type Row = Record<string, unknown>;

interface Database {
  query<T extends Row>(sql: string, params?: unknown[]): Promise<T[]>;
}

async function connect(): Promise<Database> {
  const url = process.env.DATABASE_URL;

  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    // Without a listener, a dropped idle connection would crash the process.
    pool.on("error", (error) => console.error("Idle database client", error));
    await pool.query(SCHEMA);
    return {
      query: async <T extends Row>(sql: string, params?: unknown[]) =>
        (await pool.query<T>(sql, params)).rows,
    };
  }

  // A hosted filesystem is temporary, so falling back there would lose data.
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set");

  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? ".data/pglite";
  if (!dir.startsWith("memory://")) {
    mkdirSync(dirname(dir), { recursive: true });
  }
  const lite = new PGlite(dir);
  await lite.exec(SCHEMA);
  return {
    query: async <T extends Row>(sql: string, params?: unknown[]) =>
      (await lite.query<T>(sql, params)).rows,
  };
}

// Stored on globalThis so dev-server reloads reuse one connection.
const store = globalThis as unknown as { db?: Promise<Database> };

export async function query<T extends Row>(sql: string, params?: unknown[]) {
  store.db ??= connect().catch((error) => {
    store.db = undefined;
    throw error;
  });
  return (await store.db).query<T>(sql, params);
}
