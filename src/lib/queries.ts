import "server-only";
import { cache } from "react";
import { db } from "./db";
import type { Reading } from "./readings";
import type { Reminder } from "./reminders";

export const getReadingsOn = cache(async (userId: string, date: string) => {
  const { rows } = await db().query<Reading>(
    `SELECT id, reading_date::text AS date, slot, value
       FROM readings WHERE user_id = $1 AND reading_date = $2`,
    [userId, date],
  );
  return rows;
});

/** `month` is YYYY-MM. Newest day first. */
export async function getReadingsIn(userId: string, month: string) {
  const { rows } = await db().query<Reading>(
    `SELECT id, reading_date::text AS date, slot, value
       FROM readings
      WHERE user_id = $1
        AND reading_date >= $2::date
        AND reading_date < $2::date + interval '1 month'
      ORDER BY reading_date DESC`,
    [userId, `${month}-01`],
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
