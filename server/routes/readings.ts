import { Router, type Request, type RequestHandler } from "express";
import {
  duplicateError,
  isRealDate,
  isSlot,
  MAX_PER_DAY,
  MAX_PER_DAY_ERROR,
  validateReading,
  type ReadingErrors,
} from "../../shared/readings";
import { db } from "../db";
import { getReadingsPage } from "../queries";
import { clearReports } from "../report-cache";
import { currentUser, getToday, patientsOnly, signedIn } from "../session";
import { isUuid } from "../uuid";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_PAGE = 1_000_000;
const MISSING = "This reading no longer exists.";

export const readings = Router();
readings.use(signedIn, patientsOnly);

/** A whole number from 1 to `max`, the fallback if missing, or null if invalid. */
function parseCount(text: unknown, fallback: number, max: number) {
  if (text === undefined) return fallback;
  if (typeof text !== "string" || !/^\d+$/.test(text)) return null;
  const count = Number(text);
  return count >= 1 && count <= max ? count : null;
}

/** GET /readings?page=1&limit=20: newest first. Add &date=2026-12-30 for one day. */
readings.get("/", async (req, res) => {
  const page = parseCount(req.query.page, 1, MAX_PAGE);
  if (!page) {
    return void res.status(400).json({ error: `page must be a whole number from 1 to ${MAX_PAGE}.` });
  }
  const limit = parseCount(req.query.limit, DEFAULT_LIMIT, MAX_LIMIT);
  if (!limit) {
    return void res.status(400).json({ error: `limit must be a whole number from 1 to ${MAX_LIMIT}.` });
  }
  const { date } = req.query;
  if (date !== undefined && (typeof date !== "string" || !isRealDate(date))) {
    return void res.status(400).json({ error: "date must be a real date, like 2026-12-30." });
  }

  const found = await getReadingsPage(currentUser(res).id, { page, limit, date });
  res.json({
    data: found.readings,
    pagination: { page, limit, total: found.total, totalPages: Math.ceil(found.total / limit) },
  });
});

/** Saves a new reading, or changes the one with `id`. Returns what is wrong, if anything. */
async function save(
  req: Request,
  userId: string,
  id?: string,
): Promise<{ status: number; errors: ReadingErrors } | null> {
  const date = String(req.body?.date ?? "");
  const slot = String(req.body?.slot ?? "");
  const value = String(req.body?.value ?? "");
  const errors = validateReading({ date, slot, value }, getToday(req));
  if (Object.keys(errors).length || !isSlot(slot)) return { status: 400, errors };

  const { rows: others } = await db().query<{ slot: string }>(
    `SELECT slot FROM readings
      WHERE user_id = $1 AND reading_date = $2 AND id IS DISTINCT FROM $3::uuid`,
    [userId, date, id ?? null],
  );
  if (others.length >= MAX_PER_DAY) return { status: 409, errors: { date: MAX_PER_DAY_ERROR } };
  const duplicate = { status: 409, errors: { slot: duplicateError(slot) } };
  if (others.some((other) => other.slot === slot)) return duplicate;

  try {
    const { rowCount } = id
      ? await db().query(
          `UPDATE readings SET reading_date = $3, slot = $4, value = $5, updated_at = now()
            WHERE id = $1 AND user_id = $2`,
          [id, userId, date, slot, Number(value)],
        )
      : await db().query(
          "INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)",
          [userId, date, slot, Number(value)],
        );
    if (!rowCount) return { status: 404, errors: { form: MISSING } };
  } catch (error) {
    // Two tabs saving the same slot at once: the database has the final say.
    if ((error as { code?: string }).code === "23505") return duplicate;
    throw error;
  }

  await clearReports(userId);
  return null;
}

/** POST /readings { date, slot, value } */
readings.post("/", async (req, res) => {
  const problem = await save(req, currentUser(res).id);
  if (problem) return void res.status(problem.status).json({ errors: problem.errors });
  res.sendStatus(201);
});

const realId: RequestHandler<{ id: string }> = (req, res, next) => {
  if (isUuid(req.params.id)) next();
  else res.status(404).json({ error: MISSING, errors: { form: MISSING } });
};

/** PUT /readings/:id { date, slot, value } */
readings.put("/:id", realId, async (req, res) => {
  const problem = await save(req, currentUser(res).id, req.params.id);
  if (problem) return void res.status(problem.status).json({ errors: problem.errors });
  res.sendStatus(204);
});

/** DELETE /readings/:id. Fine if it is already gone. */
readings.delete("/:id", realId, async (req, res) => {
  const userId = currentUser(res).id;
  await db().query("DELETE FROM readings WHERE id = $1 AND user_id = $2", [req.params.id, userId]);
  await clearReports(userId);
  res.sendStatus(204);
});
