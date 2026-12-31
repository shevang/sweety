import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import type { Patient, Role } from "./people";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 7;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db().query(
    "DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()",
    [userId],
  );
  await db().query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [hashToken(token), userId, expires],
  );

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db().query("DELETE FROM sessions WHERE token_hash = $1", [
      hashToken(token),
    ]);
  }
  cookieStore.delete(SESSION_COOKIE);
}

export type User = Patient & { role: Role };

/** The signed-in user, or null. Never includes the password hash. */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { rows } = await db().query<User>(
    `SELECT u.id, u.name, u.email, u.role, u.date_of_birth::text AS "dateOfBirth",
            u.patient_number AS "patientNumber"
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
});

/** For actions only a patient can do. Anyone else is sent elsewhere. */
export async function requirePatient() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role !== "patient") redirect("/dashboard");
  return user;
}
