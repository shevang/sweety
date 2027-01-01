import { db } from "./db";
import type { Doctor, Patient } from "../shared/people";
import { SLOTS, type Reading } from "../shared/readings";
import type { Reminder } from "../shared/reminders";
import { isUuid } from "./uuid";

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

/** One page of the user's readings, in the same order, and how many there are in all. */
export async function getReadingsPage(
  userId: string,
  { page, limit, date }: { page: number; limit: number; date?: string },
) {
  const [{ rows }, count] = await Promise.all([
    db().query<Reading>(
      `SELECT id, reading_date::text AS date, slot, value
         FROM readings
        WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)
        ORDER BY reading_date DESC, array_position($3::text[], slot)
        LIMIT $4 OFFSET $5`,
      [userId, date ?? null, SLOTS.map(({ id }) => id), limit, (page - 1) * limit],
    ),
    db().query<{ total: number }>(
      `SELECT count(*)::int AS total FROM readings
        WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)`,
      [userId, date ?? null],
    ),
  ]);
  return { readings: rows, total: count.rows[0].total };
}

export async function getReminders(userId: string) {
  const { rows } = await db().query<Reminder>(
    `SELECT slot, to_char(remind_at, 'HH24:MI') AS time
       FROM reminders WHERE user_id = $1`,
    [userId],
  );
  return rows;
}

/** The doctors who can view this patient's reports. */
export async function getDoctors(patientId: string) {
  const { rows } = await db().query<Doctor>(
    `SELECT u.id, u.name, u.email
       FROM doctor_patients d JOIN users u ON u.id = d.doctor_id
      WHERE d.patient_id = $1
      ORDER BY lower(u.name), u.email`,
    [patientId],
  );
  return rows;
}

const ASSIGNED_PATIENTS = `
  SELECT u.id, u.name, u.email, u.date_of_birth::text AS "dateOfBirth",
         u.patient_number AS "patientNumber"
    FROM doctor_patients d JOIN users u ON u.id = d.patient_id
   WHERE d.doctor_id = $1`;

/** Everyone who added this doctor. */
export async function getPatients(doctorId: string) {
  const { rows } = await db().query<Patient>(
    `${ASSIGNED_PATIENTS} ORDER BY lower(u.name), u.patient_number`,
    [doctorId],
  );
  return rows;
}

/** One patient, or null unless they are assigned to this doctor. */
export async function getAssignedPatient(doctorId: string, patientId: string) {
  if (!isUuid(patientId)) return null;
  const { rows } = await db().query<Patient>(`${ASSIGNED_PATIENTS} AND u.id = $2`, [
    doctorId,
    patientId,
  ]);
  return rows[0] ?? null;
}
