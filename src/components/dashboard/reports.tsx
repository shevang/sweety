"use client";

import { parseDate } from "@internationalized/date";
import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiDeleteBinLine,
  RiPencilLine,
} from "@remixicon/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Button } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { average, formatDate, slotLabel, SLOTS, type Reading } from "@/lib/readings";
import {
  formatRange,
  reportHref,
  reportRange,
  REPORTS,
  shiftReportDate,
  type ReportChoice,
  type ReportType,
} from "@/lib/reports";
import { cx } from "@/utils/cx";
import { MonthChart } from "./month-chart";
import { useReadingDialogs } from "./reading-dialogs";
import type { Draft } from "./reading-modal";

const cellButton =
  "-ms-2 inline-flex h-8 min-w-12 cursor-pointer items-center rounded-lg px-2 tabular-nums outline-none transition-colors hover:bg-accent-100 focus-visible:ring-2 focus-visible:ring-border-focus-ring";
const quietIconButton = "border-transparent text-text-secondary shadow-none";

export function Reports({
  today,
  choice,
  readings,
}: {
  today: string;
  choice: ReportChoice;
  readings: Reading[];
}) {
  const router = useRouter();
  const { openForm } = useReadingDialogs();
  const [loading, startLoading] = useTransition();
  // Moves the tab and date at once, while the readings for them load.
  const [picked, setPicked] = useOptimistic(choice);

  function show(next: ReportChoice) {
    startLoading(() => {
      setPicked(next);
      router.push(reportHref(next), { scroll: false });
    });
  }

  const step = picked.type === "daily" ? "day" : "month";
  const isLatest =
    step === "day" ? picked.date >= today : picked.date.slice(0, 7) >= today.slice(0, 7);
  const range = reportRange(choice);
  const openDraft = (draft: Draft) => openForm(draft, today);

  return (
    <>
      <Link
        href="/dashboard"
        className="-ms-1 inline-flex items-center rounded-md text-body-medium text-accent-700 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <RiArrowLeftSLine className="size-5" aria-hidden />
        Back to today
      </Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title-2-semibold text-text-primary">Reports</h1>
        <div role="group" aria-label="Report date" className="flex items-center gap-1">
          <Button
            iconOnly
            variant="secondary"
            leadingIcon={RiArrowLeftSLine}
            aria-label={`Previous ${step}`}
            onClick={() => show({ ...picked, date: shiftReportDate(picked, -1, today) })}
          />
          <DatePicker
            aria-label="Report date"
            maxValue={parseDate(today)}
            outOfRangeMessage="Date cannot be in the future."
            value={parseDate(picked.date)}
            onChange={(date) => date && show({ ...picked, date: date.toString() })}
          />
          <Button
            iconOnly
            variant="secondary"
            leadingIcon={RiArrowRightSLine}
            aria-label={`Next ${step}`}
            disabled={isLatest}
            onClick={() => show({ ...picked, date: shiftReportDate(picked, 1, today) })}
          />
        </div>
      </div>

      <Tabs
        className="mt-4"
        selectedKey={picked.type}
        onSelectionChange={(key) => {
          if (key !== picked.type) show({ ...picked, type: key as ReportType });
        }}
      >
        <TabList aria-label="Report">
          {REPORTS.map(({ id, label }) => (
            <Tab key={id} id={id}>
              {label}
            </Tab>
          ))}
        </TabList>
        <TabPanel
          id={picked.type}
          aria-busy={loading}
          className={cx("flex flex-col gap-4 transition-opacity", loading && "opacity-50")}
        >
          <h2 aria-live="polite" className="text-headline-medium text-text-primary">
            {formatRange(range)}
          </h2>
          {readings.length ? (
            <>
              <Stats readings={readings} />
              {choice.type === "daily" ? (
                <DayReadings date={choice.date} readings={readings} onOpen={openDraft} />
              ) : (
                <>
                  <div className="rounded-3xl border border-border-button-default p-4 sm:p-6">
                    <MonthChart {...range} readings={readings} />
                  </div>
                  <AllReadings readings={readings} onOpen={openDraft} />
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 rounded-3xl border border-border-button-default px-6 py-14 text-center">
              <div>
                <p className="text-headline-medium text-text-primary">No readings yet</p>
                <p className="mt-1 text-body-regular text-text-secondary">
                  Nothing was recorded for {formatRange(range)}. Add a reading and your
                  report will appear here.
                </p>
              </div>
              <Button
                leadingIcon={RiAddLine}
                onClick={() => openDraft({ date: range.to, slot: SLOTS[0].id })}
              >
                Add reading
              </Button>
            </div>
          )}
        </TabPanel>
      </Tabs>
    </>
  );
}

function Stats({ readings }: { readings: Reading[] }) {
  const values = readings.map(({ value }) => value);
  const stats = [
    { label: "Average", value: average(values), decimals: 1, unit: "mg/dl" },
    { label: "Lowest", value: Math.min(...values), unit: "mg/dl" },
    { label: "Highest", value: Math.max(...values), unit: "mg/dl" },
    { label: "Readings", value: readings.length },
  ];

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map(({ label, value, decimals, unit }) => (
        <div key={label} className="rounded-3xl border border-border-button-default p-4">
          <dt className="text-body-medium text-text-secondary">{label}</dt>
          <dd className="mt-2 text-title-1-semibold text-text-primary">
            <AnimatedNumber value={value} decimals={decimals} />{" "}
            {unit && <span className="text-body-regular text-text-secondary">{unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The daily report's list: each reading with its slot. */
function DayReadings({
  date,
  readings,
  onOpen,
}: {
  date: string;
  readings: Reading[];
  onOpen: (draft: Draft) => void;
}) {
  const { openDelete } = useReadingDialogs();
  const nextSlot = SLOTS.find(({ id }) => !readings.some(({ slot }) => slot === id));

  return (
    <div className="rounded-3xl border border-border-button-default">
      <div className="flex min-h-17 items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <h3 className="text-headline-medium text-text-primary">Readings</h3>
        {nextSlot && (
          <Button
            variant="ghost"
            leadingIcon={RiAddLine}
            onClick={() => onOpen({ date, slot: nextSlot.id })}
          >
            Add reading
          </Button>
        )}
      </div>
      <ul>
        {readings.map((reading) => {
          const label = slotLabel(reading.slot);
          return (
            <li
              key={reading.id}
              className="flex items-center gap-2 border-t border-separator-border px-4 py-3 sm:px-6"
            >
              <span className="flex-1 text-body-medium text-text-secondary">{label}</span>
              <span className="text-headline-medium text-text-primary tabular-nums">
                {reading.value}{" "}
                <span className="text-body-regular text-text-secondary">mg/dl</span>
              </span>
              <span className="flex">
                <Button
                  iconOnly
                  size="small"
                  variant="secondary"
                  className={quietIconButton}
                  leadingIcon={RiPencilLine}
                  aria-label={`Edit ${label} reading`}
                  onClick={() => onOpen(reading)}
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
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Every day in the report as a table row. */
function AllReadings({
  readings,
  onOpen,
}: {
  readings: Reading[];
  onOpen: (draft: Draft) => void;
}) {
  const dates = [...new Set(readings.map(({ date }) => date))];

  return (
    <div className="overflow-hidden rounded-3xl border border-border-button-default">
      <div className="p-4 sm:px-6">
        <h3 className="text-headline-medium text-text-primary">All readings</h3>
        <p className="mt-1 text-body-regular text-text-secondary">
          In mg/dl. Select a value to edit or delete it.
        </p>
      </div>
      <Table
        aria-label="All readings in this report"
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
                        onClick={() => onOpen(reading ?? { date, slot })}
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
                    {average(taken.map(({ value }) => value)).toFixed(1)}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
