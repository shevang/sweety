import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import logo from "@/assets/logo-orange.png";
import { Button } from "@/components/base/buttons/button";
import { Dashboard } from "@/components/dashboard/dashboard";
import { TimeZoneSync } from "@/components/dashboard/time-zone-sync";
import { db } from "@/lib/db";
import type { Reading } from "@/lib/readings";
import { getUser } from "@/lib/session";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <>
      <header className="border-b border-separator-border">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Image src={logo} alt="Sweety" loading="eager" className="h-9 w-auto" />
          <form action={logout}>
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <p className="text-body-regular text-text-secondary">
              Loading your readings…
            </p>
          }
        >
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
      <TimeZoneSync />
    </>
  );
}

async function Content({
  searchParams,
}: Pick<PageProps<"/dashboard">, "searchParams">) {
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

  const { rows } = await db().query<Reading>(
    `SELECT id, reading_date::text AS date, slot, value
       FROM readings
      WHERE user_id = $1
        AND (reading_date = $2
             OR (reading_date >= $3::date
                 AND reading_date < $3::date + interval '1 month'))
      ORDER BY reading_date DESC`,
    [user.id, today, `${month}-01`],
  );

  return (
    <Dashboard name={user.name} today={today} month={month} readings={rows} />
  );
}
