import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlDb?: NodePgDatabase;
};

function getPool(): Pool {
  if (!globalForDb.__arenaNextJsPostgresqlPool) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is required");
    }
    const isLocalhost = databaseUrl.includes("127.0.0.1") || databaseUrl.includes("localhost");
    globalForDb.__arenaNextJsPostgresqlPool = new Pool({
      connectionString: databaseUrl,
      ssl: isLocalhost ? undefined : { rejectUnauthorized: false },
    });
  }
  return globalForDb.__arenaNextJsPostgresqlPool;
}

function getDb(): NodePgDatabase {
  if (!globalForDb.__arenaNextJsPostgresqlDb) {
    globalForDb.__arenaNextJsPostgresqlDb = drizzle(getPool());
  }
  return globalForDb.__arenaNextJsPostgresqlDb;
}

export const pool = new Proxy({} as Pool, {
  get(_target, prop) {
    const target = getPool();
    const val = Reflect.get(target, prop, target);
    return typeof val === "function" ? val.bind(target) : val;
  },
});

export const db = new Proxy({} as NodePgDatabase, {
  get(_target, prop) {
    const target = getDb();
    const val = Reflect.get(target, prop, target);
    return typeof val === "function" ? val.bind(target) : val;
  },
});
