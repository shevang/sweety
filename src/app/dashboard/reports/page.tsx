import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { MonthlyReport } from "@/components/dashboard/monthly-report";
import { getReadingsIn } from "@/lib/queries";
import { getUser } from "@/lib/session";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "Monthly report" };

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

  const today = await getToday();
  const currentMonth = today.slice(0, 7);
  const { month: requested } = await searchParams;
  const month =
    typeof requested === "string" &&
    /^20\d{2}-(0[1-9]|1[0-2])$/.test(requested) &&
    requested <= currentMonth
      ? requested
      : currentMonth;

  return (
    <MonthlyReport
      today={today}
      month={month}
      readings={await getReadingsIn(user.id, month)}
    />
  );
}
