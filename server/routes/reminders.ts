import { Router } from "express";
import { parseReminders } from "../../shared/reminders";
import { db } from "../db";
import { getReminders } from "../queries";
import { currentUser, patientsOnly, signedIn } from "../session";

export const reminders = Router();
reminders.use(signedIn, patientsOnly);

/** GET /reminders: the ones that are on. */
reminders.get("/", async (_req, res) => {
  res.json({ data: await getReminders(currentUser(res).id) });
});

/** PUT /reminders [{ slot, time }]: the ones listed are on, the rest are off. */
reminders.put("/", async (req, res) => {
  const wanted = parseReminders(req.body);
  if (!wanted) return void res.status(400).json({ error: "Please check the reminder times." });

  const userId = currentUser(res).id;
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM reminders WHERE user_id = $1", [userId]);
    for (const { slot, time } of wanted) {
      await client.query(
        `INSERT INTO reminders (user_id, slot, remind_at) VALUES ($1, $2, $3)
         ON CONFLICT (user_id, slot) DO UPDATE SET remind_at = excluded.remind_at`,
        [userId, slot, time],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  res.sendStatus(204);
});
