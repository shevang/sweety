import "server-only";
import { randomUUID } from "node:crypto";
import { getReadingsBetween } from "./queries";
import type { Reading } from "./readings";
import { redis } from "./redis";

// A safety net for changes made outside the app, such as directly in SQL.
const KEEP_SECONDS = 10 * 60;
const MAX_REPORTS_PER_USER = 50;

// One hash holds all of a user's reports, so they can be cleared together.
// The marker changes on every clear. scripts/db-seed.mjs uses the same keys.
const reportsKey = (userId: string) => `reports:{${userId}}`;
const markerKey = (userId: string) => `reports:{${userId}}:marker`;

// Stores a report only if nothing was cleared since its readings were loaded.
// Otherwise a slow request could put back what a change has just cleared.
const STORE = `
  if (redis.call('GET', KEYS[2]) or '') ~= ARGV[1] then return 0 end
  if redis.call('HLEN', KEYS[1]) >= tonumber(ARGV[5]) then return 0 end
  redis.call('HSET', KEYS[1], ARGV[2], ARGV[3])
  if redis.call('TTL', KEYS[1]) < 0 then redis.call('EXPIRE', KEYS[1], ARGV[4]) end
  return 1
`;

/** A report's readings, from Redis if they are there, otherwise the database. */
export async function getReportReadings(userId: string, from: string, to: string) {
  const client = await redis();
  if (!client) return getReadingsBetween(userId, from, to);

  const field = `${from}:${to}`;
  let marker: string;
  try {
    const [current, cached] = await Promise.all([
      client.get(markerKey(userId)),
      client.hGet(reportsKey(userId), field),
    ]);
    if (cached) return JSON.parse(cached) as Reading[];
    marker = current ?? "";
  } catch {
    return getReadingsBetween(userId, from, to);
  }

  const readings = await getReadingsBetween(userId, from, to);
  await client
    .eval(STORE, {
      keys: [reportsKey(userId), markerKey(userId)],
      arguments: [
        marker,
        field,
        JSON.stringify(readings),
        String(KEEP_SECONDS),
        String(MAX_REPORTS_PER_USER),
      ],
    })
    .catch(() => {}); // The report is still correct, just not cached.
  return readings;
}

/** Call after any change to a user's readings, once it is saved. */
export async function clearReports(userId: string) {
  try {
    await (await redis())
      ?.multi()
      .set(markerKey(userId), randomUUID(), { EX: 24 * 60 * 60 })
      .del(reportsKey(userId))
      .exec();
  } catch (error) {
    // The change itself is saved. Old reports are gone within KEEP_SECONDS.
    console.error("Clearing cached reports failed:", error);
  }
}
