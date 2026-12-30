"use client";

import { RiAddLine, RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/base/buttons/button";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { AnimatedNumber } from "@/components/motion/animated-number";
import {
  average,
  formatDate,
  shiftMonth,
  slotLabel,
  SLOTS,
  type Reading,
} from "@/lib/readings";
import { MonthChart } from "./month-chart";
import { useReadingDialogs } from "./reading-dialogs";
import type { Draft } from "./reading-modal";

const cellButton =
  "-ms-2 inline-flex h-8 min-w-12 cursor-pointer items-center rounded-lg px-2 tabular-nums outline-none transition-colors hover:bg-accent-100 focus-visible:ring-2 focus-visible:ring-border-focus-ring";

export function MonthlyReport({
  today,
  month,
  readings,
}: {
  today: string;
  month: string;
  readings: Reading[];
}) {
  const router = useRouter();
  const { openForm } = useReadingDialogs();
  const [changingMonth, startMonthChange] = useTransition();

  function showMonth(next: string) {
    startMonthChange(() => {
      router.push(`/dashboard/reports?month=${next}`, { scroll: false });
    });
  }

  return (
    <>
      <Link
        href="/dashboard"
        className="-ms-1 inline-flex items-center rounded-md text-body-medium text-accent-700 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <RiArrowLeftSLine className="size-5" aria-hidden />
        Back to today
      </Link>
      <section aria-labelledby="report" className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 id="report" className="text-title-2-semibold text-text-primary">
            Monthly report
          </h1>
          <div className="flex items-center gap-1">
            <Button
              iconOnly
              variant="secondary"
              leadingIcon={RiArrowLeftSLine}
              aria-label="Previous month"
              disabled={changingMonth || month <= "2000-01"}
              onClick={() => showMonth(shiftMonth(month, -1))}
            />
            <span
              aria-live="polite"
              className="w-36 text-center text-body-medium text-text-primary"
            >
              {formatDate(`${month}-01`, { month: "long", year: "numeric" })}
            </span>
            <Button
              iconOnly
              variant="secondary"
              leadingIcon={RiArrowRightSLine}
              aria-label="Next month"
              disabled={changingMonth || month >= today.slice(0, 7)}
              onClick={() => showMonth(shiftMonth(month, 1))}
            />
          </div>
        </div>

        {readings.length ? (
          <Report
            month={month}
            readings={readings}
            onEdit={(draft) => openForm(draft, today)}
          />
        ) : (
          <p className="mt-4 rounded-3xl border border-border-button-default px-6 py-14 text-center text-body-regular text-text-secondary">
            No readings for this month yet.
          </p>
        )}
      </section>
    </>
  );
}

function Report({
  month,
  readings,
  onEdit,
}: {
  month: string;
  readings: Reading[];
  onEdit: (draft: Draft) => void;
}) {
  const values = readings.map(({ value }) => value);
  const dates = [...new Set(readings.map(({ date }) => date))];
  const stats = [
    { label: "Average", value: average(values), unit: "mg/dl" },
    { label: "Lowest", value: Math.min(...values), unit: "mg/dl" },
    { label: "Highest", value: Math.max(...values), unit: "mg/dl" },
    {
      label: "Readings",
      value: readings.length,
      unit: `on ${dates.length} ${dates.length === 1 ? "day" : "days"}`,
    },
  ];

  return (
    <div className="mt-4 flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, unit }) => (
          <div key={label} className="rounded-3xl border border-border-button-default p-4">
            <dt className="text-body-medium text-text-secondary">{label}</dt>
            <dd className="mt-2 text-title-1-semibold text-text-primary">
              <AnimatedNumber value={value} />{" "}
              <span className="text-body-regular text-text-secondary">{unit}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="rounded-3xl border border-border-button-default p-4 sm:p-6">
        <MonthChart month={month} readings={readings} />
      </div>

      <div className="overflow-hidden rounded-3xl border border-border-button-default">
        <div className="p-4 sm:px-6">
          <h2 className="text-headline-medium text-text-primary">All readings</h2>
          <p className="mt-1 text-body-regular text-text-secondary">
            In mg/dl. Select a value to edit or delete it.
          </p>
        </div>
        <Table
          aria-label="All readings this month"
          className="[&_th]:text-text-secondary sm:[&_td:first-child]:ps-6 sm:[&_th:first-child]:ps-6"
        >
          <TableHeader>
            <TableColumn isRowHeader>Date</TableColumn>
            {SLOTS.map(({ id, label }) => (
              <TableColumn key={id}>{label}</TableColumn>
            ))}
            <TableColumn>Daily average</TableColumn>
          </TableHeader>
          <TableBody>
            {dates.map((date) => {
              const taken = readings.filter((reading) => reading.date === date);
              const day = formatDate(date, { weekday: "short", day: "numeric", month: "short" });
              return (
                <TableRow key={date} id={date}>
                  <TableCell>
                    <span className="whitespace-nowrap">{day}</span>
                  </TableCell>
                  {SLOTS.map(({ id: slot }) => {
                    const reading = taken.find((item) => item.slot === slot);
                    return (
                      <TableCell key={slot}>
                        <button
                          type="button"
                          className={cellButton}
                          aria-label={
                            reading
                              ? `Edit ${slotLabel(slot)}, ${day}: ${reading.value} mg/dl`
                              : `Add ${slotLabel(slot)}, ${day}`
                          }
                          onClick={() => onEdit(reading ?? { date, slot })}
                        >
                          {reading ? (
                            reading.value
                          ) : (
                            <RiAddLine className="size-4 text-foreground-icon-tertiary" aria-hidden />
                          )}
                        </button>
                      </TableCell>
                    );
                  })}
                  <TableCell>
                    <span className="tabular-nums">
                      {average(taken.map(({ value }) => value))}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
