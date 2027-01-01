// The Express API with a real PostgreSQL. Everything happens in a temporary
// database that is deleted at the end, so your own data is never touched.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { Client } from "pg";
import { app } from "../server/app";
import { db } from "../server/db";

if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");
delete process.env.REDIS_URL; // The cache is optional, and not tested here.

const mainUrl = process.env.DATABASE_URL;
const testDatabase = `sweety_test_${randomBytes(6).toString("hex")}`;
let server: Server | undefined;

/** Runs one command on the main database, such as creating the temporary one. */
async function onMainDatabase(sql: string) {
  const client = new Client({ connectionString: mainUrl, connectionTimeoutMillis: 5000 });
  await client.connect();
  await client.query(sql).finally(() => client.end());
}

before(async () => {
  if (!mainUrl) throw new Error("DATABASE_URL is not set. See the README.");
  await onMainDatabase(`CREATE DATABASE ${testDatabase}`).catch((error) => {
    throw new Error("PostgreSQL isn't running. Start it with: npm run db", { cause: error });
  });
  const url = new URL(mainUrl);
  url.pathname = `/${testDatabase}`;
  process.env.DATABASE_URL = url.href; // Before the API connects.
  await db().query(readFileSync("db/schema.sql", "utf8"));
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve()); // 0 picks any free port.
  });
});

after(async () => {
  if (!server) return;
  server.close();
  server.closeAllConnections();
  await db().end();
  await onMainDatabase(`DROP DATABASE ${testDatabase}`);
});

/** Sends a request, signed in as whoever the cookie belongs to. */
function send(method: string, path: string, { cookie = "", body }: { cookie?: string; body?: unknown } = {}) {
  const { port } = server!.address() as AddressInfo;
  return fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers: { cookie, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Creates an account, signs in, and returns the session cookie. */
async function newPatient(email: string) {
  const account = { name: "Test Patient", email, password: "test-password" };
  assert.equal((await send("POST", "/auth/signup", { body: account })).status, 201);
  const login = await send("POST", "/auth/login", { body: account });
  assert.equal(login.status, 204);
  return login.headers.get("set-cookie")!.split(";")[0];
}

const reading = { date: "2026-10-15", slot: "fasting", value: "95" };

test("passwords are stored as bcrypt hashes, and a wrong one is refused", async () => {
  await newPatient("hash@example.com");
  const { rows } = await db().query(
    "SELECT password_hash FROM users WHERE email = 'hash@example.com'",
  );
  assert.match(rows[0].password_hash, /^\$2b\$12\$/);

  const body = { email: "hash@example.com", password: "wrong-password" };
  assert.equal((await send("POST", "/auth/login", { body })).status, 401);
});

test("readings need a signed-in user", async () => {
  assert.equal((await send("GET", "/readings")).status, 401);
  assert.equal((await send("POST", "/readings", { body: reading })).status, 401);
});

test("the API checks the value too, not just the form", async () => {
  const cookie = await newPatient("value@example.com");
  const response = await send("POST", "/readings", { cookie, body: { ...reading, value: "601" } });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    errors: { value: "Value must be between 40 and 600 mg/dl." },
  });
});

test("one reading per slot, and at most four per day", async () => {
  const cookie = await newPatient("limits@example.com");
  const add = (slot: string) => send("POST", "/readings", { cookie, body: { ...reading, slot } });

  assert.equal((await add("lunch")).status, 201);
  const duplicate = await add("lunch");
  assert.equal(duplicate.status, 409);
  assert.deepEqual(await duplicate.json(), {
    errors: { slot: "You already have an After lunch reading for this date." },
  });

  for (const slot of ["fasting", "breakfast", "dinner"]) {
    assert.equal((await add(slot)).status, 201);
  }
  const fifth = await add("fasting");
  assert.equal(fifth.status, 409);
  assert.deepEqual(await fifth.json(), {
    errors: { date: "You can add only 4 readings per day." },
  });
});

test("a patient can't see, change or delete someone else's reading", async () => {
  const owner = await newPatient("owner@example.com");
  const other = await newPatient("other@example.com");
  const list = async (cookie: string) => (await send("GET", "/readings", { cookie })).json();

  await send("POST", "/readings", { cookie: owner, body: reading });
  const [{ id }] = (await list(owner)).data;

  assert.deepEqual((await list(other)).data, []);
  const change = { cookie: other, body: { ...reading, value: "300" } };
  assert.equal((await send("PUT", `/readings/${id}`, change)).status, 404);
  await send("DELETE", `/readings/${id}`, { cookie: other });
  assert.equal((await list(owner)).data[0].value, 95); // Still there, unchanged.
});

test("GET /readings returns one page at a time, newest first", async () => {
  const cookie = await newPatient("pages@example.com");
  for (const day of ["01", "02", "03"]) {
    await send("POST", "/readings", { cookie, body: { ...reading, date: `2026-10-${day}` } });
  }
  const response = await send("GET", "/readings?page=2&limit=2", { cookie });
  const { data, pagination } = await response.json();
  assert.deepEqual(data.map(({ date }: { date: string }) => date), ["2026-10-01"]);
  assert.deepEqual(pagination, { page: 2, limit: 2, total: 3, totalPages: 2 });
});
