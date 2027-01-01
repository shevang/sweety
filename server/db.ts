import { Pool } from "pg";

let pool: Pool | undefined;

/** The connections to PostgreSQL, opened on first use. */
export function db() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 5000,
    });
    // Without a listener, losing an idle connection would crash the process.
    pool.on("error", (error) => console.error("Idle database client:", error));
  }
  return pool;
}
