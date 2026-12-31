"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { birthDateError } from "@/lib/people";
import { requirePatient } from "@/lib/session";
import { getToday } from "@/lib/today";
import { isUuid } from "@/lib/uuid";

const UNAVAILABLE = "Something went wrong. Please try again in a moment.";

/**
 * Lets a doctor view the signed-in patient's reports, and saves the patient's date
 * of birth, which the doctor needs to tell patients apart. Returns an error, or null.
 */
export async function addDoctor(input: string, birthDate: string): Promise<string | null> {
  const user = await requirePatient();
  const email = String(input ?? "").trim().toLowerCase();
  if (!email) return "Enter your doctor's email address.";
  const date = String(birthDate ?? "");
  const problem = birthDateError(date, await getToday());
  if (problem) return problem;

  try {
    const { rows } = await db().query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1 AND role = 'doctor'",
      [email],
    );
    if (!rows[0]) return "No doctor account uses this email. Please check it with your doctor.";
    const { rowCount } = await db().query(
      `WITH saved AS (UPDATE users SET date_of_birth = $3 WHERE id = $1)
       INSERT INTO doctor_patients (patient_id, doctor_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [user.id, rows[0].id, date],
    );
    refresh();
    if (!rowCount) return "This doctor can already view your reports.";
  } catch (error) {
    console.error("Adding a doctor failed:", error);
    return UNAVAILABLE;
  }

  return null;
}

/** Returns an error message, or null when the doctor no longer has access. */
export async function removeDoctor(doctorId: string): Promise<string | null> {
  const user = await requirePatient();
  if (!isUuid(doctorId)) return UNAVAILABLE;

  try {
    await db().query(
      "DELETE FROM doctor_patients WHERE patient_id = $1 AND doctor_id = $2",
      [user.id, doctorId],
    );
  } catch (error) {
    console.error("Removing a doctor failed:", error);
    return UNAVAILABLE;
  }

  refresh();
  return null;
}

/** Returns an error message, or null when saved. */
export async function saveBirthDate(input: string): Promise<string | null> {
  const user = await requirePatient();
  const date = String(input ?? "");
  const problem = birthDateError(date, await getToday());
  if (problem) return problem;

  try {
    await db().query("UPDATE users SET date_of_birth = $2 WHERE id = $1", [user.id, date]);
  } catch (error) {
    console.error("Saving a date of birth failed:", error);
    return UNAVAILABLE;
  }

  refresh();
  return null;
}
