import "server-only";
import { cache } from "react";
import { db } from "./db";
import { SLOTS, type Reading } from "./readings";
import type { Reminder } from "./reminders";

export const getReadingsOn = cache(async (userId: string, date: string) => {
  const { rows } = await db().query<Reading>(
    `SELECT id, reading_date::text AS date, slot, value
       FROM readings WHERE user_id = $1 AND reading_date = $2`,
    [userId, date],
  );
  return rows;
});

/** Both days included. Newest day first, each day in slot order. */
export async function getReadingsBetween(userId: string, from: string, to: string) {
  const { rows } = await db().query<Reading>(
    `SELECT id, reading_date::text AS date, slot, value
       FROM readings
      WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
      ORDER BY reading_date DESC, array_position($4::text[], slot)`,
    [userId, from, to, SLOTS.map(({ id }) => id)],
  );
  return rows;
}

export const getReminders = cache(async (userId: string) => {
  const { rows } = await db().query<Reminder>(
    `SELECT slot, to_char(remind_at, 'HH24:MI') AS time
       FROM reminders WHERE user_id = $1`,
    [userId],
  );
  return rows;
});
