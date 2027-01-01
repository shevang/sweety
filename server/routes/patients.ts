import { Router, type RequestHandler } from "express";
import type { Patient } from "../../shared/people";
import { getAssignedPatient, getPatients } from "../queries";
import { currentUser, doctorsOnly, getToday, signedIn } from "../session";
import { sendReport, sendReportPdf } from "./reports";

export const patients = Router();
patients.use(signedIn, doctorsOnly);

/** GET /patients: everyone who added this doctor. */
patients.get("/", async (req, res) => {
  res.json({ data: await getPatients(currentUser(res).id), today: getToday(req) });
});

/** Checked on every request, so removing a doctor works straight away. */
const assigned: RequestHandler<{ id: string }> = async (req, res, next) => {
  const patient = await getAssignedPatient(currentUser(res).id, req.params.id);
  if (!patient) return void res.status(404).json({ error: "Patient not found." });
  res.locals.patient = patient;
  next();
};

/** GET /patients/:id/reports?type=monthly&date=2026-10-15 */
patients.get("/:id/reports", assigned, (req, res) =>
  sendReport(req, res, res.locals.patient as Patient),
);

/** GET /patients/:id/reports/pdf?type=monthly&date=2026-10-15 */
patients.get("/:id/reports/pdf", assigned, (req, res) =>
  sendReportPdf(req, res, res.locals.patient as Patient),
);
