import "server-only";
import type { NextRequest } from "next/server";
import type { Patient } from "./people";
import { getReportReadings } from "./report-cache";
import { reportFileName, reportPdf } from "./report-pdf";
import { parseReportChoice, reportRange } from "./reports";
import { getToday } from "./today";

// Health data: never kept by browsers or anything in between.
const headers = { "Cache-Control": "private, no-store" };

export function refuseDownload(status: number, error: string) {
  return Response.json({ error }, { status, headers });
}

/** The report in the address, as a PDF. Check first that the user may see it. */
export async function downloadReport(request: NextRequest, patient: Patient) {
  const today = await getToday();
  const choice = parseReportChoice(Object.fromEntries(request.nextUrl.searchParams), today);
  const { from, to } = reportRange(choice, today);
  const readings = await getReportReadings(patient.id, from, to);
  if (!readings.length) return refuseDownload(404, "This report has no readings.");

  try {
    const pdf = await reportPdf({ patient, choice, today, readings });
    return new Response(new Uint8Array(pdf), {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${reportFileName({ patient, choice, today })}"`,
      },
    });
  } catch (error) {
    console.error("Making a PDF report failed:", error);
    return refuseDownload(500, "The PDF could not be made. Please try again.");
  }
}
