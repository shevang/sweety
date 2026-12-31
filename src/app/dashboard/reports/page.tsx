import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { Reports } from "@/components/dashboard/reports";
import { getReportReadings } from "@/lib/report-cache";
import { parseReportChoice, reportRange } from "@/lib/reports";
import { getUser } from "@/lib/session";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "Reports" };

// The boundary lives in the page, not the shared layout, so moving between
// dashboard pages shows it straight away instead of waiting for the data.
export default function ReportsPage({ searchParams }: PageProps<"/dashboard/reports">) {
  return (
    <Suspense fallback={<LoadingReadings />}>
      <ReportContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ReportContent({
  searchParams,
}: Pick<PageProps<"/dashboard/reports">, "searchParams">) {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role !== "patient") redirect("/dashboard");

  const today = await getToday();
  const choice = parseReportChoice(await searchParams, today);
  const { from, to } = reportRange(choice, today);

  return (
    <Reports
      today={today}
      choice={choice}
      readings={await getReportReadings(user.id, from, to)}
    />
  );
}
