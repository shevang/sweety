import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import logo from "@/assets/logo-orange.png";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { buttonStyles } from "@/components/base/buttons/button";
import { ReadingDialogsProvider } from "@/components/dashboard/reading-dialogs";
import { ReminderAlerts } from "@/components/dashboard/reminder-alerts";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { TimeZoneSync } from "@/components/dashboard/time-zone-sync";
import { getDay, getMe } from "@/lib/api";
import { cx } from "@/utils/cx";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <ReadingDialogsProvider>
      <header className="border-b border-separator-border">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/dashboard"
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <Image src={logo} alt="Sweety" loading="eager" className="h-7 w-auto min-[360px]:h-8 sm:h-9" />
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle collapsed />
            <Suspense fallback={null}>
              <DoctorsLink />
            </Suspense>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={null}>
          <Reminders />
        </Suspense>
        {children}
      </main>
      <TimeZoneSync />
    </ReadingDialogsProvider>
  );
}

async function DoctorsLink() {
  const me = await getMe();
  if (me?.user.role !== "patient") return null;
  const { base, size, variant, label } = buttonStyles;
  return (
    <Link href="/dashboard/doctors" className={cx(base, size.medium, variant.secondary)}>
      <span className={label.medium}>My doctors</span>
    </Link>
  );
}

async function Reminders() {
  const me = await getMe();
  // Signed out: the page itself redirects to sign in. Doctors have no readings.
  if (me?.user.role !== "patient") return null;
  const { readings, reminders } = await getDay(me.today);
  return (
    <ReminderAlerts
      today={me.today}
      recorded={readings.map(({ slot }) => slot)}
      reminders={reminders}
    />
  );
}
