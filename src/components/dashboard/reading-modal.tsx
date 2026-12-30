"use client";

import { parseDate } from "@internationalized/date";
import {
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
} from "react";
import { deleteReading, saveReading } from "@/app/dashboard/actions";
import { Button } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { hintTextClassName } from "@/components/base/input/hint-text";
import { Input } from "@/components/base/input/input";
import {
  AlertDialog,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  formatDate,
  slotLabel,
  SLOTS,
  validateReading,
  type Reading,
  type ReadingErrors,
  type SlotId,
} from "@/lib/readings";

/** A reading to edit, or the date and slot to start a new one with. */
export type Draft = { id?: string; date: string; slot: SlotId; value?: number };

// Wide enough for the calendar to sit next to the form.
const WIDE = "(min-width: 1160px)";

function useIsWide() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

function ErrorText({ id, children }: { id?: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className={hintTextClassName(true)}>
      {children}
    </p>
  );
}

export function ReadingModal({
  draft,
  today,
  isOpen,
  onOpenChange,
  onSaved,
  onDelete,
}: {
  draft: Draft;
  today: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (date: string) => void;
  onDelete: (reading: Reading) => void;
}) {
  const [date, setDate] = useState(draft.date);
  const [slot, setSlot] = useState<string>(draft.slot);
  const [value, setValue] = useState(draft.value?.toString() ?? "");
  const [errors, setErrors] = useState<ReadingErrors>({});
  const [pending, startTransition] = useTransition();
  const isWide = useIsWide();
  const { id } = draft;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const input = { date, slot, value };
    const invalid = validateReading(input, today);
    setErrors(invalid);
    if (Object.keys(invalid).length) return;

    startTransition(async () => {
      try {
        const rejected = await saveReading(input, id);
        if (rejected) setErrors(rejected);
        else onSaved(date);
      } catch {
        setErrors({ form: "Couldn't reach the server. Please try again." });
      }
    });
  }

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="sm">
      <ModalHeader title={id ? "Edit reading" : "Add reading"} />
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-col gap-2">
        <ModalBody className="flex flex-col gap-4">
          <div role="group" aria-labelledby="reading-date" className="flex flex-col items-start gap-1">
            <span id="reading-date" className="text-body-medium text-text-primary">
              Date
            </span>
            <DatePicker
              aria-label="Reading date"
              className="w-full"
              // Beside the form; on small screens, over it so the calendar fits.
              placement={isWide ? "right top" : "bottom"}
              offset={isWide ? 28 : -80}
              maxValue={parseDate(today)}
              outOfRangeMessage="Date cannot be in the future."
              value={parseDate(date)}
              onChange={(next) => {
                if (!next) return;
                setDate(next.toString());
                setErrors({
                  ...errors,
                  date: validateReading({ date: next.toString(), slot, value }, today).date,
                });
              }}
            />
            <ErrorText>{errors.date}</ErrorText>
          </div>

          <div className="flex flex-col gap-1">
            <Select
              label="Time slot"
              selectedKey={slot}
              onSelectionChange={(key) => {
                setSlot(String(key));
                setErrors({ ...errors, slot: undefined });
              }}
            >
              {SLOTS.map(({ id: slotId, label }) => (
                <SelectItem key={slotId} id={slotId} textValue={label}>
                  {label}
                </SelectItem>
              ))}
            </Select>
            <ErrorText>{errors.slot}</ErrorText>
          </div>

          <div className="flex flex-col gap-1">
            <Input
              label="Glucose value"
              name="value"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              placeholder="40 to 600"
              value={value}
              onChange={(next) => {
                setValue(next);
                setErrors({ ...errors, value: undefined });
              }}
              isInvalid={Boolean(errors.value)}
              errorMessage={errors.value}
              fieldClassName={
                errors.value
                  ? undefined
                  : "border border-border-button-default bg-background-primary-default focus-within:border-brand focus-within:ring-0"
              }
              trailingAddon={
                <span className="text-body-regular text-text-secondary">mg/dl</span>
              }
            />
          </div>
          <ErrorText>{errors.form}</ErrorText>
        </ModalBody>
        <ModalFooter>
          {id && (
            <Button
              variant="secondary"
              className="text-text-destructive sm:me-auto"
              disabled={pending}
              onClick={() =>
                onDelete({ id, date: draft.date, slot: draft.slot, value: draft.value! })
              }
            >
              Delete
            </Button>
          )}
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : id ? "Save changes" : "Add reading"}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

export function DeleteDialog({
  reading,
  isOpen,
  onOpenChange,
}: {
  reading: Reading;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [error, setError] = useState<string>();
  const day = formatDate(reading.date, { day: "numeric", month: "long", year: "numeric" });

  return (
    <AlertDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title="Delete this reading?"
      description={`${slotLabel(reading.slot)}, ${day}: ${reading.value} mg/dl. This can't be undone.`}
      confirmLabel="Delete"
      pendingLabel="Deleting…"
      onConfirm={async () => {
        setError(undefined);
        const failure = await deleteReading(reading.id).catch(
          () => "Couldn't reach the server. Please try again.",
        );
        if (failure) {
          setError(failure);
          throw new Error(failure); // Keeps the dialog open.
        }
      }}
    >
      {error && <ErrorText>{error}</ErrorText>}
    </AlertDialog>
  );
}
