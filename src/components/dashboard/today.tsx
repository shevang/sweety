"use client";

import { RiAddLine, RiDeleteBinLine, RiPencilLine } from "@remixicon/react";
import { useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { average, formatDate, SLOTS, type Reading } from "@shared/readings";
import type { Reminder } from "@shared/reminders";
import { ArcNav } from "./arc-nav";
import { useReadingDialogs } from "./reading-dialogs";
import { ReminderModal } from "./reminder-modal";

const quietIconButton = "border-transparent bg-transparent text-text-secondary shadow-none hover:text-brand";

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
        className="flex items-center justify-between gap-4 rounded-3xl bg-brand-panel p-5 text-text-white sm:p-6"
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

      <h2 className="mt-6 text-body-semibold text-text-primary">Today&apos;s readings</h2>
      {/* Side by side, or a list where four across would be too tight. */}
      <ul className="mt-2 divide-y divide-separator-border rounded-2xl border border-border-button-default md:grid md:grid-cols-4 md:divide-x md:divide-y-0">
        {SLOTS.map(({ id, label }) => {
          const reading = readings.find(({ slot }) => slot === id);
          return (
            <li
              key={id}
              className="flex h-10 items-center gap-1 ps-3 pe-1 md:h-auto md:flex-wrap md:gap-y-0 md:py-2 md:ps-4 md:pe-2"
            >
              <h3 className="flex-1 text-body-regular text-text-secondary md:flex-none md:basis-full">
                {label}
              </h3>
              {reading ? (
                <>
                  <p className="text-body-semibold text-text-primary md:flex-1">
                    <AnimatedNumber value={reading.value} />{" "}
                    <span className="text-caption-1-regular text-text-secondary">mg/dl</span>
                  </p>
                  <div className="flex">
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
                <>
                  <p className="hidden flex-1 text-caption-1-regular text-text-secondary md:block">
                    Not recorded
                  </p>
                  <Button
                    iconOnly
                    size="small"
                    variant="secondary"
                    className="border-transparent bg-transparent text-brand shadow-none"
                    leadingIcon={RiAddLine}
                    aria-label={`Add ${label} reading`}
                    onClick={() => openForm({ date: today, slot: id }, today)}
                  />
                </>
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
