"use client";

import { parseDate } from "@internationalized/date";
import { useId } from "react";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { hintTextClassName } from "@/components/base/input/hint-text";
import { EARLIEST_BIRTH } from "@shared/people";
import { useMediaQuery } from "@/lib/use-media-query";

/** The calendar from the reports page, starting with a choice of year. */
export function BirthDateField({
  label,
  value,
  today,
  error,
  inModal,
  onChange,
}: {
  label: string;
  value: string;
  today: string;
  error?: string;
  /** Inside a small modal, which leaves less room beside the field. */
  inModal?: boolean;
  onChange: (date: string) => void;
}) {
  const id = useId();
  const isWide = useMediaQuery(inModal ? "(min-width: 1160px)" : "(min-width: 768px)");

  return (
    <div role="group" aria-labelledby={id} className="flex flex-col">
      <span id={id} className="text-body-medium text-text-primary">
        {label}
      </span>
      <DatePicker
        chooseYear
        aria-label={label}
        className="mt-1 w-full"
        // Beside the field when there is room, so a whole month fits in a short
        // window. Otherwise below it, or over a modal's form.
        placement={isWide ? "right top" : "bottom"}
        offset={isWide ? 28 : inModal ? -200 : 4}
        minValue={parseDate(EARLIEST_BIRTH)}
        maxValue={parseDate(today)}
        outOfRangeMessage="Choose a date from 1900 to today."
        isInvalid={Boolean(error)}
        value={value ? parseDate(value) : null}
        onChange={(date) => date && onChange(date.toString())}
      />
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        <p className="mt-1 text-caption-1-medium text-text-secondary">
          Your doctor sees your age, worked out from this.
        </p>
      )}
    </div>
  );
}

export function FieldError({ children }: { children: string }) {
  return (
    <p role="alert" className={`mt-1 ${hintTextClassName(true)}`}>
      {children}
    </p>
  );
}
