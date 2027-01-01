"use client";

import { RiAlarmLine } from "@remixicon/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/base/buttons/button";
import { slotLabel, todayIn, type SlotId } from "@shared/readings";
import { minutesOf, type Reminder } from "@shared/reminders";
import { useReadingDialogs } from "./reading-dialogs";

/** How long after its time a reminder keeps showing. */
const SHOW_FOR_MINUTES = 60;

function subscribeToClock(onChange: () => void) {
  const timer = setInterval(onChange, 10_000);
  // Timers are slowed in background tabs, so catch up on return.
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** "YYYY-MM-DD HH:MM" on the user's clock. */
function readClock() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  const date = todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
  return `${date} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function ReminderAlerts({
  today,
  recorded,
  reminders,
}: {
  today: string;
  recorded: SlotId[];
  reminders: Reminder[];
}) {
  const router = useRouter();
  const { openForm } = useReadingDialogs();
  const clock = useSyncExternalStore(subscribeToClock, readClock, () => "");
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [date, time] = clock.split(" ");

  // The tab was left open past midnight: load the new day.
  const newDay = Boolean(date) && date > today;
  useEffect(() => {
    if (newDay) router.refresh();
  }, [newDay, router]);

  const due =
    date === today
      ? reminders
          .filter(({ slot, time: at }) => {
            const late = minutesOf(time) - minutesOf(at);
            return late >= 0 && late < SHOW_FOR_MINUTES && !recorded.includes(slot);
          })
          .sort((a, b) => b.time.localeCompare(a.time))[0]
      : undefined;
  const key = due && `${today} ${due.slot} ${due.time}`;
  const label = due && slotLabel(due.slot);

  useEffect(() => {
    if (!key || !label) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    // Shared between tabs, so each reminder notifies once.
    if (localStorage.getItem("last-reminder") === key) return;
    localStorage.setItem("last-reminder", key);
    try {
      new Notification("Time to check your glucose", {
        body: `${label} reading isn't recorded yet.`,
        tag: key,
      });
    } catch {
      // Some mobile browsers don't allow this; the message on the page remains.
    }
  }, [key, label]);

  if (!due || !key || dismissed.includes(key)) return null;

  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-center gap-3 rounded-3xl border border-brand-soft-border bg-brand-soft px-4 py-3"
    >
      <RiAlarmLine className="size-5 shrink-0 text-brand" aria-hidden />
      <p className="min-w-40 flex-1 text-body-medium text-text-primary">
        Time for your {label} reading.
      </p>
      <div className="flex gap-2">
        <Button
          size="small"
          variant="secondary"
          onClick={() => setDismissed((all) => [...all, key])}
        >
          Dismiss
        </Button>
        <Button
          size="small"
          onClick={() => openForm({ date: today, slot: due.slot }, today)}
        >
          Record now
        </Button>
      </div>
    </div>
  );
}
