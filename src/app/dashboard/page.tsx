import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { PatientList } from "@/components/dashboard/patient-list";
import { Today } from "@/components/dashboard/today";
import { getDay, getMe, getPatients } from "@/lib/api";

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
  const me = await getMe();
  if (!me) redirect("/login");

  const { user, today } = me;
  if (user.role === "doctor") {
    return <PatientList name={user.name} today={today} patients={await getPatients()} />;
  }
  return <Today name={user.name} today={today} {...await getDay(today)} />;
}
