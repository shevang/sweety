import { Router, type Request, type Response } from "express";
import type { Patient } from "../../shared/people";
import { parseReportChoice, reportRange } from "../../shared/reports";
import { getReportReadings } from "../report-cache";
import { reportFileName, reportPdf } from "../report-pdf";
import { currentUser, getToday, patientsOnly, signedIn } from "../session";

/** The report asked for in the address. Check first that the user may see it. */
export async function sendReport(req: Request, res: Response, patient: Patient) {
  const today = getToday(req);
  const choice = parseReportChoice(req.query, today);
  const { from, to } = reportRange(choice);
  const readings = await getReportReadings(patient.id, from, to);
  res.json({ patient, today, choice, from, to, readings });
}

/** The same report as a PDF file. */
export async function sendReportPdf(req: Request, res: Response, patient: Patient) {
  const today = getToday(req);
  const choice = parseReportChoice(req.query, today);
  const { from, to } = reportRange(choice);
  const readings = await getReportReadings(patient.id, from, to);
  if (!readings.length) {
    return void res.status(404).json({ error: "This report has no readings." });
  }
  const pdf = await reportPdf({ patient, choice, today, readings });
  res
    .type("application/pdf")
    .set("Content-Disposition", `attachment; filename="${reportFileName(patient, choice)}"`)
    .send(pdf);
}

export const reports = Router();
reports.use(signedIn, patientsOnly);

/** GET /reports?type=monthly&date=2026-10-15: type is daily, month-to-date or monthly. */
reports.get("/", (req, res) => sendReport(req, res, currentUser(res)));

/** GET /reports/pdf?type=monthly&date=2026-10-15 */
reports.get("/pdf", (req, res) => sendReportPdf(req, res, currentUser(res)));
