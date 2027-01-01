import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { MyDoctors } from "@/components/dashboard/my-doctors";
import { getDoctors, getMe } from "@/lib/api";

export const metadata: Metadata = { title: "My doctors" };

export default function DoctorsPage() {
  return (
    <Suspense fallback={<LoadingReadings label="Loading your doctors" />}>
      <DoctorsContent />
    </Suspense>
  );
}

async function DoctorsContent() {
  const [me, doctors] = await Promise.all([getMe(), getDoctors()]);
  if (!me) redirect("/login");
  return <MyDoctors user={me.user} today={me.today} doctors={doctors} />;
}
