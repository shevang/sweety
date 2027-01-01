import { Router } from "express";
import { birthDateError } from "../../shared/people";
import { db } from "../db";
import { getDoctors } from "../queries";
import { currentUser, getToday, patientsOnly, signedIn } from "../session";
import { isUuid } from "../uuid";

/** The doctors who can view the signed-in patient's reports. */
export const doctors = Router();
doctors.use(signedIn, patientsOnly);

/** GET /doctors */
doctors.get("/", async (_req, res) => {
  res.json({ data: await getDoctors(currentUser(res).id) });
});

/**
 * POST /doctors { email, dateOfBirth }: adds a doctor, and saves the patient's date of
 * birth, which the doctor needs to tell patients apart.
 */
doctors.post("/", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const dateOfBirth = String(req.body?.dateOfBirth ?? "");
  const problem = email
    ? birthDateError(dateOfBirth, getToday(req))
    : "Enter your doctor's email address.";
  if (problem) return void res.status(400).json({ error: problem });

  const { rows } = await db().query<{ id: string }>(
    "SELECT id FROM users WHERE email = $1 AND role = 'doctor'",
    [email],
  );
  if (!rows[0]) {
    return void res.status(404).json({
      error: "No doctor account uses this email. Please check it with your doctor.",
    });
  }
  const { rowCount } = await db().query(
    `WITH saved AS (UPDATE users SET date_of_birth = $3 WHERE id = $1)
     INSERT INTO doctor_patients (patient_id, doctor_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [currentUser(res).id, rows[0].id, dateOfBirth],
  );
  if (!rowCount) {
    return void res.status(409).json({ error: "This doctor can already view your reports." });
  }
  res.sendStatus(201);
});

/** PUT /doctors/date-of-birth { dateOfBirth }: what doctors see as the patient's age. */
doctors.put("/date-of-birth", async (req, res) => {
  const dateOfBirth = String(req.body?.dateOfBirth ?? "");
  const problem = birthDateError(dateOfBirth, getToday(req));
  if (problem) return void res.status(400).json({ error: problem });
  await db().query("UPDATE users SET date_of_birth = $2 WHERE id = $1", [
    currentUser(res).id,
    dateOfBirth,
  ]);
  res.sendStatus(204);
});

/** DELETE /doctors/:id: that doctor can no longer view the reports. */
doctors.delete("/:id", async (req, res) => {
  if (!isUuid(req.params.id)) return void res.status(404).json({ error: "Doctor not found." });
  await db().query("DELETE FROM doctor_patients WHERE patient_id = $1 AND doctor_id = $2", [
    currentUser(res).id,
    req.params.id,
  ]);
  res.sendStatus(204);
});
