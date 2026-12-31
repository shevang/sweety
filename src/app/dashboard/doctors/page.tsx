import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingReadings } from "@/components/dashboard/loading-readings";
import { MyDoctors } from "@/components/dashboard/my-doctors";
import { getDoctors } from "@/lib/queries";
import { getUser } from "@/lib/session";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "My doctors" };

export default function DoctorsPage() {
  return (
    <Suspense fallback={<LoadingReadings label="Loading your doctors" />}>
      <DoctorsContent />
    </Suspense>
  );
}

async function DoctorsContent() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role !== "patient") redirect("/dashboard");

  const [today, doctors] = await Promise.all([getToday(), getDoctors(user.id)]);
  return <MyDoctors user={user} today={today} doctors={doctors} />;
}
