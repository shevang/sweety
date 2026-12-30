// Runs a local PostgreSQL server for development, using DATABASE_URL.
// Data is kept in .postgres/. Stop it with Ctrl+C.
import { existsSync } from "node:fs";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { migrate } from "./db-migrate.mjs";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
const url = new URL(process.env.DATABASE_URL);
if (!["localhost", "127.0.0.1"].includes(url.hostname)) {
  throw new Error("DATABASE_URL is not local, so there is no server to start.");
}

const database = url.pathname.slice(1);
const databaseDir = path.resolve(".postgres");
const server = new EmbeddedPostgres({
  databaseDir,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  port: Number(url.port || 5432),
  authMethod: "scram-sha-256",
  persistent: true,
  // Windows would otherwise default to a non-Unicode encoding.
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

if (!existsSync(path.join(databaseDir, "PG_VERSION"))) await server.initialise();
await server.start();

const admin = server.getPgClient();
await admin.connect();
const { rowCount } = await admin.query(
  "SELECT 1 FROM pg_database WHERE datname = $1",
  [database],
);
await admin.end();
if (!rowCount) await server.createDatabase(database);

await migrate();
console.log(`PostgreSQL is ready on port ${url.port || 5432} (Ctrl+C to stop).`);
