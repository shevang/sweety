// Applies db/schema.sql to the database in DATABASE_URL.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import pg from "pg";

export async function migrate() {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query(
      await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"),
    );
  } finally {
    await client.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  await migrate();
  console.log("Schema is up to date.");
}
