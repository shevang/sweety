// The daily reminder log, shared by worker.mjs and reminders-now.mjs.
import pg from "pg";
import { createClient } from "redis";

export const QUEUE = "reminder-log";
export const READINGS_PER_DAY = 4;

/** A Redis client for BullMQ. It keeps trying to reconnect if Redis goes away. */
export function connectRedis() {
  if (!process.env.REDIS_URL) throw new Error("REDIS_URL is not set.");
  return createClient({ url: process.env.REDIS_URL });
}

/** YYYY-MM-DD in this computer's time zone. */
export function localDate(time) {
  const date = new Date(time);
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Records every patient with fewer than four readings on `date`, and returns how
 * many there are. Running it again for the same date replaces its records.
 */
export async function writeReminderLog(date) {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  try {
    await client.query("BEGIN"); // All or nothing: closing without COMMIT undoes it.
    await client.query("DELETE FROM reminder_log WHERE log_date = $1", [date]);
    const { rowCount } = await client.query(
      `INSERT INTO reminder_log (user_id, log_date, readings)
       SELECT u.id, $1, count(r.id)
       FROM users u
       LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1
       WHERE u.role = 'patient'
       GROUP BY u.id
       HAVING count(r.id) < $2`,
      [date, READINGS_PER_DAY],
    );
    await client.query("COMMIT");
    return rowCount;
  } finally {
    await client.end();
  }
}
