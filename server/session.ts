// Sign-in sessions, and the checks that guard the routes.
import { createHash, randomBytes } from "node:crypto";
import type { Request, RequestHandler, Response } from "express";
import type { User } from "../shared/people";
import { todayIn } from "../shared/readings";
import { db } from "./db";

const SESSION_COOKIE = "session";
const SESSION_DAYS = 7;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const tokenOf = (req: Request): string | undefined => {
  const token: unknown = req.cookies[SESSION_COOKIE];
  return typeof token === "string" ? token : undefined;
};

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

export async function createSession(res: Response, userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db().query("DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()", [userId]);
  await db().query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [hashToken(token), userId, expires],
  );

  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, expires });
}

export async function deleteSession(req: Request, res: Response) {
  const token = tokenOf(req);
  if (token) await db().query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

/** The signed-in user, or null. Never includes the password hash. */
async function findUser(req: Request): Promise<User | null> {
  const token = tokenOf(req);
  if (!token) return null;
  const { rows } = await db().query<User>(
    `SELECT u.id, u.name, u.email, u.role, u.date_of_birth::text AS "dateOfBirth",
            u.patient_number AS "patientNumber"
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

/** Lets a request through only when someone is signed in. */
export const signedIn: RequestHandler = async (req, res, next) => {
  const user = await findUser(req);
  if (!user) return void res.status(401).json({ error: "Please sign in." });
  res.locals.user = user;
  next();
};

/** Use after `signedIn`. */
export const patientsOnly: RequestHandler = (_req, res, next) => {
  if (currentUser(res).role === "patient") next();
  else res.status(403).json({ error: "Only patients can do this." });
};

/** Use after `signedIn`. */
export const doctorsOnly: RequestHandler = (_req, res, next) => {
  if (currentUser(res).role === "doctor") next();
  else res.status(403).json({ error: "Only doctors can do this." });
};

/** The user that `signedIn` found. */
export const currentUser = (res: Response) => res.locals.user as User;

/** Today for this user. The browser stores its time zone in a cookie. */
export function getToday(req: Request) {
  try {
    return todayIn(req.cookies.tz || "UTC");
  } catch {
    return todayIn("UTC"); // Not a real time zone.
  }
}
