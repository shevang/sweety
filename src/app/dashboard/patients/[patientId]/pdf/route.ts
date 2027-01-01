import type { NextRequest } from "next/server";
import { getAssignedPatient } from "@/lib/queries";
import { downloadReport, refuseDownload } from "@/lib/report-download";
import { getUser } from "@/lib/session";

/** The same as /dashboard/reports/pdf, for a doctor's patient. */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/dashboard/patients/[patientId]/pdf">,
) {
  const user = await getUser();
  if (!user) return refuseDownload(401, "Please sign in again.");
  if (user.role !== "doctor") return refuseDownload(403, "Only doctors can do this.");

  // Checked on every download, so removing a doctor works straight away.
  const patient = await getAssignedPatient(user.id, (await params).patientId);
  if (!patient) return refuseDownload(404, "Patient not found.");
  return downloadReport(request, patient);
}
