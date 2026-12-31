import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { PatientList } from "@/components/dashboard/patient-list";
import { Today } from "@/components/dashboard/today";
import { getPatients, getReadingsOn, getReminders } from "@/lib/queries";
import { getUser } from "@/lib/session";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "Dashboard" };

// The boundary lives in the page, not the shared layout, so moving between
// dashboard pages shows it straight away instead of waiting for the data.
export default function DashboardPage() {
  return (
    <Suspense fallback={<LoadingReadings label="Loading" />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const user = await getUser();
  if (!user) redirect("/login");

  const today = await getToday();
  if (user.role === "doctor") {
    return <PatientList name={user.name} today={today} patients={await getPatients(user.id)} />;
  }
  const [readings, reminders] = await Promise.all([
    getReadingsOn(user.id, today),
    getReminders(user.id),
  ]);

  return (
    <Today name={user.name} today={today} readings={readings} reminders={reminders} />
  );
}
