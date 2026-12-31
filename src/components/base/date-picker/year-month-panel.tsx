"use client";

import { useContext, useState, type ReactNode } from "react";
import { CalendarDate } from "@internationalized/date";
import { CalendarStateContext, useLocale } from "react-aria-components";
import {
  ChevronLeft16,
  ChevronRight16,
  MonthPanel,
  TitleButton,
} from "@/components/base/date-picker/shared";
import { cx } from "@/utils/cx";

const YEARS_PER_PAGE = 20;

/**
 * Sweety addition: `MonthPanel` for dates that can be decades away, such as a
 * date of birth. Its title opens a choice of year, then month, then day.
 * Goes inside a `Calendar`.
 */
export function YearMonthPanel({
  min,
  max,
  startWithYears,
}: {
  min: CalendarDate;
  max: CalendarDate;
  startWithYears: boolean;
}) {
  const { locale } = useLocale();
  const calendar = useContext(CalendarStateContext)!;
  const shown = calendar.visibleRange.start;
  const [view, setView] = useState<"years" | "months" | "days">(startWithYears ? "years" : "days");
  const [year, setYear] = useState(shown.year);
  // Pages end at the latest year, so the first one is full.
  const [page, setPage] = useState(Math.floor((max.year - shown.year) / YEARS_PER_PAGE));

  if (view === "days") {
    return (
      <MonthPanel
        offset={0}
        showPrev
        showNext
        onTitlePress={() => {
          setYear(shown.year);
          setPage(Math.floor((max.year - shown.year) / YEARS_PER_PAGE));
          setView("years");
        }}
      />
    );
  }

  if (view === "years") {
    const last = max.year - page * YEARS_PER_PAGE;
    const years = Array.from({ length: YEARS_PER_PAGE }, (_, i) => last - YEARS_PER_PAGE + 1 + i);
    return (
      <Panel
        title={`${Math.max(years[0], min.year)} – ${last}`}
        previous={{ label: "Earlier years", disabled: years[0] <= min.year, go: () => setPage(page + 1) }}
        next={{ label: "Later years", disabled: page === 0, go: () => setPage(page - 1) }}
      >
        <div className="grid grid-cols-4 gap-2">
          {years.map((item) => (
            <Choice
              key={item}
              selected={item === year}
              disabled={item < min.year}
              onSelect={() => {
                setYear(item);
                setView("months");
              }}
            >
              {item}
            </Choice>
          ))}
        </div>
      </Panel>
    );
  }

  const monthName = (month: number, style: "short" | "long") =>
    new Intl.DateTimeFormat(locale, { month: style, timeZone: "UTC" }).format(
      new Date(Date.UTC(2024, month - 1, 1)),
    );
  return (
    <Panel
      title={String(year)}
      onTitlePress={() => {
        setPage(Math.floor((max.year - year) / YEARS_PER_PAGE));
        setView("years");
      }}
      previous={{ label: "Previous year", disabled: year <= min.year, go: () => setYear(year - 1) }}
      next={{ label: "Next year", disabled: year >= max.year, go: () => setYear(year + 1) }}
    >
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 12 }, (_, index) => {
          const first = new CalendarDate(year, index + 1, 1);
          return (
            <Choice
              key={index}
              label={`${monthName(index + 1, "long")} ${year}`}
              selected={year === shown.year && index + 1 === shown.month}
              disabled={
                first.compare(max) > 0 || first.add({ months: 1 }).compare(min) <= 0
              }
              onSelect={() => {
                calendar.setFocusedDate(first);
                calendar.setFocused(true);
                setView("days");
              }}
            >
              {monthName(index + 1, "short")}
            </Choice>
          );
        })}
      </div>
    </Panel>
  );
}

type Step = { label: string; disabled: boolean; go: () => void };

const chevron =
  "flex size-4 cursor-pointer items-center justify-center rounded-[3px] text-text-secondary outline-none transition-colors duration-150 ease hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:invisible";

/** The same card as `MonthPanel`, and as tall as its longest month. */
function Panel({
  title,
  onTitlePress,
  previous,
  next,
  children,
}: {
  title: string;
  onTitlePress?: () => void;
  previous: Step;
  next: Step;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[334px] w-[326px] shrink-0 flex-col gap-5 rounded-2xl bg-background-primary-default p-[15px] shadow-xs">
      <div className="flex items-center justify-between">
        <button type="button" aria-label={previous.label} disabled={previous.disabled} onClick={previous.go} className={chevron}>
          <ChevronLeft16 />
        </button>
        {onTitlePress ? (
          <TitleButton onPress={onTitlePress}>{title}</TitleButton>
        ) : (
          <span aria-live="polite" className="text-body-medium text-text-primary tabular-nums">
            {title}
          </span>
        )}
        <button type="button" aria-label={next.label} disabled={next.disabled} onClick={next.go} className={chevron}>
          <ChevronRight16 />
        </button>
      </div>
      {children}
    </div>
  );
}

function Choice({
  label,
  selected,
  disabled,
  onSelect,
  children,
}: {
  label?: string;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      autoFocus={selected}
      aria-label={label}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cx(
        "h-11 cursor-pointer rounded-lg text-body-medium text-text-primary tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:text-text-tertiary disabled:opacity-50",
        selected ? "bg-date-range-edge-background" : "enabled:hover:bg-brand-soft-hover",
      )}
    >
      {children}
    </button>
  );
}
