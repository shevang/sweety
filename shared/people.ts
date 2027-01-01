// Shared by the browser and the server.
import { isRealDate } from "./readings";

export type Role = "patient" | "doctor";

/** What a doctor sees of a patient, besides their readings. */
export type Patient = {
  id: string;
  name: string;
  email: string;
  /** YYYY-MM-DD, or null if they haven't given one. */
  dateOfBirth: string | null;
  patientNumber: number;
};

/** Whoever is signed in. */
export type User = Patient & { role: Role };

export type Doctor = { id: string; name: string; email: string };

export const EARLIEST_BIRTH = "1900-01-01";

export function formatPatientNumber(number: number) {
  return `SW-${number}`;
}

/** What is wrong with a date of birth, if anything. */
export function birthDateError(date: string, today: string) {
  if (!isRealDate(date) || date < EARLIEST_BIRTH) return "Select your date of birth.";
  if (date > today) return "Date of birth cannot be in the future.";
}

/** "41 years", from two YYYY-MM-DD dates. */
export function formatAge(dateOfBirth: string | null, today: string) {
  if (!dateOfBirth) return "Age not given";
  const hadBirthday = today.slice(5) >= dateOfBirth.slice(5);
  const years = +today.slice(0, 4) - +dateOfBirth.slice(0, 4) - (hadBirthday ? 0 : 1);
  if (years < 1) return "Under 1 year";
  return years === 1 ? "1 year" : `${years} years`;
}
