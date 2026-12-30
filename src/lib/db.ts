import "server-only";
import { Pool } from "pg";

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { pool?: Pool };

export function db() {
  if (!globalForDb.pool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 5000,
    });
    // Without a listener, losing an idle connection would crash the process.
    pool.on("error", (error) => console.error("Idle database client:", error));
    globalForDb.pool = pool;
  }
  return globalForDb.pool;
}
