import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { Today } from "@/components/dashboard/today";
import { getReadingsOn, getReminders } from "@/lib/queries";
import { getUser } from "@/lib/session";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "Dashboard" };

// The boundary lives in the page, not the shared layout, so moving between
// dashboard pages shows it straight away instead of waiting for the data.
export default function DashboardPage() {
  return (
    <Suspense fallback={<LoadingReadings />}>
      <TodayContent />
    </Suspense>
  );
}

async function TodayContent() {
  const user = await getUser();
  if (!user) redirect("/login");

  const today = await getToday();
  const [readings, reminders] = await Promise.all([
    getReadingsOn(user.id, today),
    getReminders(user.id),
  ]);

  return (
    <Today name={user.name} today={today} readings={readings} reminders={reminders} />
  );
}
