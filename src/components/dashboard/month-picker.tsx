"use client";

import { RiArrowLeftSLine, RiArrowRightSLine, RiCalendarLine } from "@remixicon/react";
import { useState } from "react";
import {
  Button as AriaButton,
  Dialog,
  DialogTrigger,
  Popover,
} from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import {
  popoverClassName,
  triggerButtonClassName,
} from "@/components/base/date-picker/shared";
import { formatDate } from "@shared/readings";
import { cx } from "@/utils/cx";

type MonthPickerProps = {
  /** YYYY-MM, like the two limits. */
  value: string;
  min: string;
  max: string;
  onChange: (month: string) => void;
  "aria-label": string;
};

/** The date picker's look, but with months to choose from and no days. */
export function MonthPicker(props: MonthPickerProps) {
  return (
    <DialogTrigger>
      <AriaButton className={triggerButtonClassName}>
        <RiCalendarLine className="size-5 shrink-0 text-foreground-icon-primary" aria-hidden />
        <span className="px-1 text-body-medium whitespace-nowrap text-text-primary">
          {formatDate(`${props.value}-01`, { month: "short", year: "numeric" })}
        </span>
      </AriaButton>
      <Popover placement="bottom end" offset={4} className={cx(popoverClassName, "p-2")}>
        <Dialog aria-label={props["aria-label"]} className="outline-none">
          {({ close }) => (
            <Months
              {...props}
              onChange={(month) => {
                close();
                if (month !== props.value) props.onChange(month);
              }}
            />
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}

// Mounted each time the popover opens, so it always starts at the chosen year.
function Months({ value, min, max, onChange }: MonthPickerProps) {
  const [year, setYear] = useState(Number(value.slice(0, 4)));

  return (
    <div className="w-72 max-w-full rounded-2xl bg-background-primary-default p-3 shadow-xs">
      <div className="flex items-center justify-between">
        <Button
          iconOnly
          size="small"
          variant="secondary"
          leadingIcon={RiArrowLeftSLine}
          aria-label="Previous year"
          disabled={year <= Number(min.slice(0, 4))}
          onClick={() => setYear(year - 1)}
        />
        <span aria-live="polite" className="text-body-medium text-text-primary tabular-nums">
          {year}
        </span>
        <Button
          iconOnly
          size="small"
          variant="secondary"
          leadingIcon={RiArrowRightSLine}
          aria-label="Next year"
          disabled={year >= Number(max.slice(0, 4))}
          onClick={() => setYear(year + 1)}
        />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1">
        {Array.from({ length: 12 }, (_, index) => {
          const month = `${year}-${String(index + 1).padStart(2, "0")}`;
          const selected = month === value;
          return (
            <button
              key={month}
              type="button"
              autoFocus={selected}
              aria-pressed={selected}
              aria-label={formatDate(`${month}-01`, { month: "long", year: "numeric" })}
              disabled={month < min || month > max}
              onClick={() => onChange(month)}
              className={cx(
                "h-10 cursor-pointer rounded-lg text-body-medium text-text-primary outline-none transition-colors focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:text-text-tertiary disabled:opacity-50",
                selected ? "bg-date-range-edge-background" : "enabled:hover:bg-brand-soft-hover",
              )}
            >
              {formatDate(`${month}-01`, { month: "short" })}
            </button>
          );
        })}
      </div>
    </div>
  );
}
