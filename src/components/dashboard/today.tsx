"use client";

import { RiAddLine, RiDeleteBinLine, RiPencilLine } from "@remixicon/react";
import { useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { average, formatDate, SLOTS, type Reading } from "@/lib/readings";
import type { Reminder } from "@/lib/reminders";
import { ArcNav } from "./arc-nav";
import { useReadingDialogs } from "./reading-dialogs";
import { ReminderModal } from "./reminder-modal";

const quietIconButton = "border-transparent text-text-secondary shadow-none";

export function Today({
  name,
  today,
  readings,
  reminders,
}: {
  name: string;
  today: string;
  readings: Reading[];
  reminders: Reminder[];
}) {
  const { openForm, openDelete } = useReadingDialogs();
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [remindersKey, setRemindersKey] = useState(0);

  const nextSlot =
    SLOTS.find(({ id }) => !readings.some(({ slot }) => slot === id)) ?? SLOTS[0];

  return (
    // Leaves room to scroll the last card clear of the fixed arc.
    <div className="pb-40">
      <section
        aria-label="Today"
        className="flex items-center justify-between gap-4 rounded-3xl bg-brand p-5 text-text-white sm:p-6"
      >
        <div className="min-w-0">
          <h1 className="text-title-1-semibold break-words">Hello, {name}</h1>
          <p className="mt-1 text-headline-medium">
            {formatDate(today, { weekday: "long", day: "numeric", month: "long" })}
            {" · "}
            {readings.length} of {SLOTS.length} readings today
          </p>
        </div>
        <dl className="shrink-0 rounded-2xl bg-background-full px-4 py-3 text-center">
          <dt className="text-caption-1-medium text-text-secondary">Daily average</dt>
          <dd className="mt-1 text-title-2-semibold text-text-primary">
            {readings.length ? (
              <>
                <AnimatedNumber
                  value={average(readings.map(({ value }) => value))}
                  decimals={1}
                />{" "}
                <span className="text-caption-1-regular text-text-secondary">mg/dl</span>
              </>
            ) : (
              <span className="text-body-medium text-text-secondary">None yet</span>
            )}
          </dd>
        </dl>
      </section>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {SLOTS.map(({ id, label }) => {
          const reading = readings.find(({ slot }) => slot === id);
          return (
            <li
              key={id}
              className="relative flex min-h-16 items-center gap-2 rounded-3xl border border-border-button-default px-4 py-3 sm:min-h-34 sm:flex-col sm:items-stretch sm:justify-between sm:p-4"
            >
              <h2 className="flex-1 text-body-medium text-text-secondary sm:flex-none sm:leading-8">
                {label}
              </h2>
              {reading ? (
                <>
                  <p className="text-title-2-semibold text-text-primary sm:text-title-1-semibold">
                    <AnimatedNumber value={reading.value} />{" "}
                    <span className="text-body-regular text-text-secondary">mg/dl</span>
                  </p>
                  <div className="flex sm:absolute sm:end-4 sm:top-4">
                    <Button
                      iconOnly
                      size="small"
                      variant="secondary"
                      className={quietIconButton}
                      leadingIcon={RiPencilLine}
                      aria-label={`Edit ${label} reading`}
                      onClick={() => openForm(reading, today)}
                    />
                    <Button
                      iconOnly
                      size="small"
                      variant="secondary"
                      className={quietIconButton}
                      leadingIcon={RiDeleteBinLine}
                      aria-label={`Delete ${label} reading`}
                      onClick={() => openDelete(reading)}
                    />
                  </div>
                </>
              ) : (
                <Button
                  variant="ghost"
                  leadingIcon={RiAddLine}
                  aria-label={`Add ${label} reading`}
                  onClick={() => openForm({ date: today, slot: id }, today)}
                >
                  Add
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <ArcNav
        onAdd={() => openForm({ date: today, slot: nextSlot.id }, today)}
        onSetReminder={() => {
          setRemindersKey((key) => key + 1); // Start from what's saved.
          setRemindersOpen(true);
        }}
      />
      {remindersKey > 0 && (
        <ReminderModal
          key={remindersKey}
          reminders={reminders}
          isOpen={remindersOpen}
          onOpenChange={setRemindersOpen}
        />
      )}
    </div>
  );
}
