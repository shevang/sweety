"use server";

import bcrypt from "bcrypt";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role } from "@/lib/people";
import { createSession, deleteSession } from "@/lib/session";

const BCRYPT_COST = 12;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", BCRYPT_COST);

const UNAVAILABLE = "Something went wrong. Please try again in a moment.";

export type AuthState = {
  error: string;
  name?: string;
  email?: string;
  role?: Role;
} | null;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function signup(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const name = text(formData, "name").trim();
  const email = text(formData, "email").trim().toLowerCase();
  const password = text(formData, "password");
  const role: Role = text(formData, "role") === "doctor" ? "doctor" : "patient";
  const fail = (error: string) => ({ error, name, email, role });

  if (!name || name.length > 100) {
    return fail("Enter your name (up to 100 characters).");
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail("Enter a valid email address.");
  }
  if (password.length < 8) {
    return fail("Use a password of at least 8 characters.");
  }
  // bcrypt silently ignores everything past 72 bytes.
  if (Buffer.byteLength(password) > 72) {
    return fail("That password is too long. Use up to 72 characters.");
  }

  try {
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    const { rowCount } = await db().query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [name, email, passwordHash, role],
    );
    if (!rowCount) return fail("An account with this email already exists.");
  } catch (error) {
    console.error("Sign up failed:", error);
    return fail(UNAVAILABLE);
  }

  redirect("/login?registered=1");
}

export async function login(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = text(formData, "email").trim().toLowerCase();
  const password = text(formData, "password");

  try {
    const { rows } = await db().query<{ id: string; password_hash: string }>(
      "SELECT id, password_hash FROM users WHERE email = $1",
      [email],
    );
    const user = rows[0];
    const matches = await bcrypt.compare(
      password,
      user?.password_hash ?? DUMMY_HASH,
    );
    if (!user || !matches) {
      return { error: "Incorrect email or password.", email };
    }
    await createSession(user.id);
  } catch (error) {
    console.error("Sign in failed:", error);
    return { error: UNAVAILABLE, email };
  }

  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
