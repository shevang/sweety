import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { Reports } from "@/components/dashboard/reports";
import { getPatientReport } from "@/lib/api";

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
  const { patientId } = await params;
  const { today, choice, readings, patient } = await getPatientReport(
    patientId,
    await searchParams,
  );
  return <Reports today={today} choice={choice} readings={readings} patient={patient} />;
}
