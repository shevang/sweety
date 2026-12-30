"use client";

import { parseTime, type Time } from "@internationalized/date";
import { useState, useTransition, type FormEvent } from "react";
import { saveReminders } from "@/app/dashboard/actions";
import { Button } from "@/components/base/buttons/button";
import { hintTextClassName } from "@/components/base/input/hint-text";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Switch } from "@/components/base/switch/switch";
import { TimeField } from "@/components/base/time-field/time-field";
import { SLOTS, slotLabel } from "@/lib/readings";
import { DEFAULT_TIMES, type Reminder } from "@/lib/reminders";

export function ReminderModal({
  reminders,
  isOpen,
  onOpenChange,
}: {
  reminders: Reminder[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [rows, setRows] = useState(() =>
    SLOTS.map(({ id }) => {
      const saved = reminders.find(({ slot }) => slot === id);
      return {
        slot: id,
        on: Boolean(saved),
        time: parseTime(saved?.time ?? DEFAULT_TIMES[id]) as Time | null,
      };
    }),
  );
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const blocked =
    typeof Notification !== "undefined" && Notification.permission === "denied";

  function update(slot: string, change: { on?: boolean; time?: Time | null }) {
    setError(undefined);
    setRows((all) =>
      all.map((row) => (row.slot === slot ? { ...row, ...change } : row)),
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const enabled = rows.filter(({ on }) => on);
    const incomplete = enabled.find(({ time }) => !time);
    if (incomplete) {
      setError(`Please enter a time for ${slotLabel(incomplete.slot)}.`);
      return;
    }

    // Browsers only show this prompt in response to a click. The answer doesn't
    // hold up saving: reminders also show inside the app.
    if (
      enabled.length &&
      typeof Notification !== "undefined" &&
      Notification.permission === "default"
    ) {
      void Notification.requestPermission();
    }

    startTransition(async () => {
      const failure = await saveReminders(
        enabled.map(({ slot, time }) => ({
          slot,
          time: time!.toString().slice(0, 5),
        })),
      ).catch(() => "Couldn't reach the server. Please try again.");
      if (failure) setError(failure);
      else onOpenChange(false);
    });
  }

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="sm">
      <ModalHeader
        title="Set reminder"
        description="We'll remind you if a reading isn't recorded by its time. Reminders appear while Sweety is open in your browser."
      />
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-col gap-2">
        <ModalBody className="flex flex-col gap-2">
          {rows.map(({ slot, on, time }) => (
            <div key={slot} className="flex min-h-11 items-center justify-between gap-3">
              <Switch isSelected={on} onChange={(next) => update(slot, { on: next })}>
                {slotLabel(slot)}
              </Switch>
              <TimeField
                aria-label={`${slotLabel(slot)} reminder time`}
                className="w-32 shrink-0"
                isDisabled={!on}
                value={time}
                onChange={(next) => update(slot, { time: next })}
              />
            </div>
          ))}
          {blocked && (
            <p className="text-caption-1-medium text-text-secondary">
              Notifications are blocked for this site, so reminders will only show
              inside Sweety. You can allow them in your browser settings.
            </p>
          )}
          {error && (
            <p role="alert" className={hintTextClassName(true)}>
              {error}
            </p>
          )}
        </ModalBody>
        <ModalFooter>
          <Button variant="secondary" disabled={pending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save reminders"}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
