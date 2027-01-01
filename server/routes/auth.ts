import bcrypt from "bcrypt";
import { Router, type Request } from "express";
import type { Role } from "../../shared/people";
import { db } from "../db";
import { createSession, currentUser, deleteSession, getToday, signedIn } from "../session";

const BCRYPT_COST = 12;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", BCRYPT_COST);

export const auth = Router();

/** A text field of the request's body. It can hold anything, whatever the types say. */
function text(req: Request, key: string) {
  const value: unknown = req.body?.[key];
  return typeof value === "string" ? value : "";
}

// The same rules as scripts/db-seed.mjs.
function signupError(name: string, email: string, password: string) {
  if (!name || name.length > 100) return "Enter your name (up to 100 characters).";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address.";
  }
  if (password.length < 8) return "Use a password of at least 8 characters.";
  // bcrypt silently ignores everything past 72 bytes.
  if (Buffer.byteLength(password) > 72) {
    return "That password is too long. Use up to 72 characters.";
  }
}

/** POST /auth/signup { name, email, password, role } */
auth.post("/signup", async (req, res) => {
  const name = text(req, "name").trim();
  const email = text(req, "email").trim().toLowerCase();
  const password = text(req, "password");
  const role: Role = text(req, "role") === "doctor" ? "doctor" : "patient";

  const error = signupError(name, email, password);
  if (error) return void res.status(400).json({ error });

  const { rowCount } = await db().query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING`,
    [name, email, await bcrypt.hash(password, BCRYPT_COST), role],
  );
  if (!rowCount) {
    return void res.status(409).json({ error: "An account with this email already exists." });
  }
  res.sendStatus(201);
});

/** POST /auth/login { email, password } */
auth.post("/login", async (req, res) => {
  const email = text(req, "email").trim().toLowerCase();
  const { rows } = await db().query<{ id: string; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = $1",
    [email],
  );
  const user = rows[0];
  const matches = await bcrypt.compare(text(req, "password"), user?.password_hash ?? DUMMY_HASH);
  if (!user || !matches) {
    return void res.status(401).json({ error: "Incorrect email or password." });
  }
  await createSession(res, user.id);
  res.sendStatus(204);
});

/** POST /auth/logout */
auth.post("/logout", async (req, res) => {
  await deleteSession(req, res);
  res.sendStatus(204);
});

/** GET /auth/me: the signed-in user, and the date it is for them. */
auth.get("/me", signedIn, (req, res) => {
  res.json({ user: currentUser(res), today: getToday(req) });
});
