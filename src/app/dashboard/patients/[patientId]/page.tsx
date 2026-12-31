import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { Reports } from "@/components/dashboard/reports";
import { getAssignedPatient } from "@/lib/queries";
import { getReportReadings } from "@/lib/report-cache";
import { parseReportChoice, reportRange } from "@/lib/reports";
import { getUser } from "@/lib/session";
import { getToday } from "@/lib/today";

type Props = PageProps<"/dashboard/patients/[patientId]">;

// No name here: titles end up in the browser's history.
export const metadata: Metadata = { title: "Patient reports" };

export default function PatientPage(props: Props) {
  return (
    <Suspense fallback={<LoadingReadings label="Loading the patient's readings" />}>
      <PatientReports {...props} />
    </Suspense>
  );
}

async function PatientReports({ params, searchParams }: Props) {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role !== "doctor") redirect("/dashboard");

  // Checked on every request, so removing a doctor works straight away.
  const patient = await getAssignedPatient(user.id, (await params).patientId);
  if (!patient) notFound();

  const today = await getToday();
  const choice = parseReportChoice(await searchParams, today);
  const { from, to } = reportRange(choice, today);

  return (
    <Reports
      today={today}
      choice={choice}
      readings={await getReportReadings(patient.id, from, to)}
      patient={patient}
    />
  );
}
