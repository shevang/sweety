import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { Reports } from "@/components/dashboard/reports";
import { getReport } from "@/lib/api";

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
  const { today, choice, readings } = await getReport(await searchParams);
  return <Reports today={today} choice={choice} readings={readings} />;
}
