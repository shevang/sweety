"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import {
  duplicateError,
  isSlot,
  MAX_PER_DAY,
  MAX_PER_DAY_ERROR,
  validateReading,
  type ReadingErrors,
  type ReadingInput,
} from "@/lib/readings";
import { clearReports } from "@/lib/report-cache";
import { parseReminders, type Reminder } from "@/lib/reminders";
import { requirePatient } from "@/lib/session";
import { getToday } from "@/lib/today";
import { isUuid } from "@/lib/uuid";

const UNAVAILABLE = "Something went wrong. Please try again in a moment.";
const MISSING = "This reading no longer exists.";

/** Adds a reading, or changes the one with `id`. Returns null when saved. */
export async function saveReading(
  input: ReadingInput,
  id?: string,
): Promise<ReadingErrors | null> {
  const user = await requirePatient();

  // Server Actions can be called with anything, whatever the types say.
  const date = String(input?.date ?? "");
  const slot = String(input?.slot ?? "");
  const value = String(input?.value ?? "");
  const errors = validateReading({ date, slot, value }, await getToday());
  if (Object.keys(errors).length || !isSlot(slot)) return errors;
  if (id !== undefined && !isUuid(id)) return { form: MISSING };

  try {
    const { rows: others } = await db().query<{ slot: string }>(
      `SELECT slot FROM readings
        WHERE user_id = $1 AND reading_date = $2 AND id IS DISTINCT FROM $3::uuid`,
      [user.id, date, id ?? null],
    );
    if (others.length >= MAX_PER_DAY) return { date: MAX_PER_DAY_ERROR };
    if (others.some((other) => other.slot === slot)) {
      return { slot: duplicateError(slot) };
    }

    const { rowCount } = id
      ? await db().query(
          `UPDATE readings SET reading_date = $3, slot = $4, value = $5, updated_at = now()
            WHERE id = $1 AND user_id = $2`,
          [id, user.id, date, slot, Number(value)],
        )
      : await db().query(
          "INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)",
          [user.id, date, slot, Number(value)],
        );
    if (!rowCount) return { form: MISSING };
  } catch (error) {
    // Two tabs saving the same slot at once: the database has the final say.
    if ((error as { code?: string }).code === "23505") {
      return { slot: duplicateError(slot) };
    }
    console.error("Saving a reading failed:", error);
    return { form: UNAVAILABLE };
  }

  await clearReports(user.id);
  refresh();
  return null;
}

/** Returns an error message, or null when the reading is gone. */
export async function deleteReading(id: string): Promise<string | null> {
  const user = await requirePatient();
  if (!isUuid(id)) return MISSING;

  try {
    await db().query("DELETE FROM readings WHERE id = $1 AND user_id = $2", [
      id,
      user.id,
    ]);
  } catch (error) {
    console.error("Deleting a reading failed:", error);
    return UNAVAILABLE;
  }

  await clearReports(user.id);
  refresh();
  return null;
}

/** Replaces all reminders: the ones listed are on, the rest are off. */
export async function saveReminders(input: Reminder[]): Promise<string | null> {
  const user = await requirePatient();
  const reminders = parseReminders(input);
  if (!reminders) return "Please check the reminder times.";

  try {
    const client = await db().connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM reminders WHERE user_id = $1", [user.id]);
      for (const { slot, time } of reminders) {
        await client.query(
          `INSERT INTO reminders (user_id, slot, remind_at) VALUES ($1, $2, $3)
           ON CONFLICT (user_id, slot) DO UPDATE SET remind_at = excluded.remind_at`,
          [user.id, slot, time],
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Saving reminders failed:", error);
    return UNAVAILABLE;
  }

  refresh();
  return null;
}
