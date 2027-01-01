import type { NextRequest } from "next/server";
import { downloadReport, refuseDownload } from "@/lib/report-download";
import { getUser } from "@/lib/session";

/** GET /dashboard/reports/pdf?type=monthly&date=2026-12-01: a patient's own report. */
export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) return refuseDownload(401, "Please sign in again.");
  if (user.role !== "patient") return refuseDownload(403, "Only patients have readings.");
  return downloadReport(request, user);
}
