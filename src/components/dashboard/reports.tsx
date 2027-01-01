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
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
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
import { formatAge, formatPatientNumber, type Patient } from "@shared/people";
import { average, formatDate, slotLabel, SLOTS, type Reading } from "@shared/readings";
import {
  EARLIEST,
  formatRange,
  moveToMonth,
  reportHref,
  reportRange,
  REPORTS,
  reportStats,
  shiftReportDate,
  type ReportChoice,
  type ReportType,
} from "@shared/reports";
import { cx } from "@/utils/cx";
import { DownloadReport } from "./download-report";
import { MonthChart } from "./month-chart";
import { MonthPicker } from "./month-picker";
import { Pager } from "./pager";
import { useReadingDialogs } from "./reading-dialogs";
import type { Draft } from "./reading-modal";

const cellButton =
  "-ms-2 inline-flex h-8 min-w-12 cursor-pointer items-center rounded-lg px-2 tabular-nums outline-none transition-colors hover:bg-brand-soft-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring";
const quietIconButton = "border-transparent bg-transparent text-text-secondary shadow-none hover:text-brand";

/** With `patient`, their doctor is looking: the report can't be changed. */
export function Reports({
  today,
  choice,
  readings,
  patient,
}: {
  today: string;
  choice: ReportChoice;
  readings: Reading[];
  patient?: Patient;
}) {
  const router = useRouter();
  const { openForm } = useReadingDialogs();
  const [loading, startLoading] = useTransition();
  // Moves the tab and date at once, while the readings for them load.
  const [picked, setPicked] = useOptimistic(choice);

  function show(next: ReportChoice) {
    startLoading(() => {
      setPicked(next);
      router.push(reportHref(next, path), { scroll: false });
    });
  }

  const step = picked.type === "daily" ? "day" : "month";
  const isLatest =
    step === "day" ? picked.date >= today : picked.date.slice(0, 7) >= today.slice(0, 7);
  const range = reportRange(choice);
  const path = patient ? `/dashboard/patients/${patient.id}` : "/dashboard/reports";
  const pdfPath = patient ? `/api/patients/${patient.id}/reports/pdf` : "/api/reports/pdf";
  const openDraft = patient ? undefined : (draft: Draft) => openForm(draft, today);

  return (
    <>
      <Link
        href="/dashboard"
        className="-ms-1 inline-flex items-center rounded-md text-body-medium text-brand-link outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <RiArrowLeftSLine className="size-5" aria-hidden />
        {patient ? "Back to my patients" : "Back to today"}
      </Link>
      {patient && (
        <section aria-label="Patient" className="mt-4 rounded-3xl bg-brand-soft p-4 sm:px-6">
          <p className="text-title-3-semibold break-words text-text-primary">{patient.name}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 text-body-regular text-text-primary">
            <span>{formatAge(patient.dateOfBirth, today)}</span>
            <span>Patient ID {formatPatientNumber(patient.patientNumber)}</span>
            <bdi className="min-w-0 break-words">{patient.email}</bdi>
          </p>
        </section>
      )}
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
          {picked.type === "monthly" ? (
            <MonthPicker
              aria-label="Report month"
              value={picked.date.slice(0, 7)}
              min={EARLIEST.slice(0, 7)}
              max={today.slice(0, 7)}
              onChange={(month) =>
                show({ ...picked, date: moveToMonth(picked.date, month, today) })
              }
            />
          ) : (
            <DatePicker
              aria-label="Report date"
              maxValue={parseDate(today)}
              outOfRangeMessage="Date cannot be in the future."
              value={parseDate(picked.date)}
              onChange={(date) => date && show({ ...picked, date: date.toString() })}
            />
          )}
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
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div aria-live="polite">
              <h2 className="text-headline-medium text-text-primary">{formatRange(range)}</h2>
              {choice.type === "monthly" && (
                <p className="mt-1 text-body-regular text-text-secondary">
                  The month before {formatDate(choice.date, { month: "long", year: "numeric" })}
                </p>
              )}
            </div>
            {readings.length > 0 && (
              <DownloadReport
                key={reportHref(choice, path)} // An error belongs to one report.
                href={reportHref(choice, pdfPath)}
                disabled={loading}
              />
            )}
          </div>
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
                  <AllReadings
                    key={formatRange(range)} // Another report starts from its own page.
                    readings={readings}
                    onOpen={openDraft}
                  />
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 rounded-3xl border border-border-button-default px-6 py-14 text-center">
              <div>
                <p className="text-headline-medium text-text-primary">No readings yet</p>
                <p className="mt-1 text-body-regular text-text-secondary">
                  Nothing was recorded for {formatRange(range)}.
                  {openDraft && " Add a reading and your report will appear here."}
                </p>
              </div>
              {openDraft && (
                <Button
                  leadingIcon={RiAddLine}
                  onClick={() => openDraft({ date: range.to, slot: SLOTS[0].id })}
                >
                  Add reading
                </Button>
              )}
            </div>
          )}
        </TabPanel>
      </Tabs>
    </>
  );
}

function Stats({ readings }: { readings: Reading[] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {reportStats(readings).map(({ label, value, decimals, unit }) => (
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

/** The daily report's list: each reading with its slot. Without `onOpen`, view only. */
function DayReadings({
  date,
  readings,
  onOpen,
}: {
  date: string;
  readings: Reading[];
  onOpen?: (draft: Draft) => void;
}) {
  const { openDelete } = useReadingDialogs();
  const nextSlot = SLOTS.find(({ id }) => !readings.some(({ slot }) => slot === id));

  return (
    <div className="rounded-3xl border border-border-button-default">
      <div className="flex min-h-17 items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <h3 className="text-headline-medium text-text-primary">Readings</h3>
        {onOpen && nextSlot && (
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
              {onOpen && (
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
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const DAYS_PER_PAGE = 10;

/**
 * Every day with readings, as a table row. The page is in the URL: ?page=2.
 * Without `onOpen`, view only.
 */
function AllReadings({
  readings,
  onOpen,
}: {
  readings: Reading[];
  onOpen?: (draft: Draft) => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  // Kept here as well as in the URL, so changing page never waits for the router.
  const [requested, setRequested] = useState(Number(useSearchParams().get("page")));
  useEffect(() => {
    const onBackOrForward = () =>
      setRequested(Number(new URLSearchParams(window.location.search).get("page")));
    window.addEventListener("popstate", onBackOrForward);
    return () => window.removeEventListener("popstate", onBackOrForward);
  }, []);

  const dates = [...new Set(readings.map(({ date }) => date))];

  const totalPages = Math.ceil(dates.length / DAYS_PER_PAGE);
  const page = Number.isInteger(requested)
    ? Math.min(Math.max(requested, 1), totalPages)
    : 1;
  const first = (page - 1) * DAYS_PER_PAGE;
  const shown = dates.slice(first, first + DAYS_PER_PAGE);

  function showPage(next: number) {
    setRequested(next);
    const params = new URLSearchParams(window.location.search);
    params.set("page", String(next));
    window.history.pushState(null, "", `?${params}`);
    card.current?.scrollIntoView();
  }

  return (
    <div
      ref={card}
      className="scroll-mt-4 overflow-hidden rounded-3xl border border-border-button-default"
    >
      <div className="p-4 sm:px-6">
        <h3 className="text-headline-medium text-text-primary">All readings</h3>
        <p className="mt-1 text-body-regular text-text-secondary">
          In mg/dl.{onOpen && " Select a value to edit or delete it."}
        </p>
      </div>
      <Table
        aria-label="All readings in this report"
        className="[&_th]:text-text-secondary! sm:[&_td:first-child]:ps-6! sm:[&_th:first-child]:ps-6!"
      >
        <TableHeader>
          <TableColumn isRowHeader>Date</TableColumn>
          {SLOTS.map(({ id, label }) => (
            <TableColumn key={id}>{label}</TableColumn>
          ))}
          <TableColumn>Daily average</TableColumn>
        </TableHeader>
        <TableBody>
          {shown.map((date) => {
            const taken = readings.filter((reading) => reading.date === date);
            const day = formatDate(date, {
              weekday: "short",
              day: "numeric",
              month: "short",
            });
            return (
              <TableRow key={date} id={date}>
                <TableCell>
                  <span className="whitespace-nowrap">{day}</span>
                </TableCell>
                {SLOTS.map(({ id: slot }) => {
                  const reading = taken.find((item) => item.slot === slot);
                  if (!onOpen) {
                    return (
                      <TableCell key={slot}>
                        <span className="tabular-nums">{reading?.value ?? "–"}</span>
                      </TableCell>
                    );
                  }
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
      {totalPages > 1 && (
        <div className="flex flex-col gap-3 border-t border-separator-border p-4 sm:px-6">
          <Pager
            aria-label="Pages of readings"
            page={page}
            totalPages={totalPages}
            onChange={showPage}
          />
          <p aria-live="polite" className="text-center text-body-regular text-text-secondary">
            Days {first + 1} to {first + shown.length} of {dates.length}
          </p>
        </div>
      )}
    </div>
  );
}
