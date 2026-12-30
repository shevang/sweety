"use client";

import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiDeleteBinLine,
  RiPencilLine,
} from "@remixicon/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
import { DeleteDialog, ReadingModal, type Draft } from "./reading-modal";

const cellButton =
  "-ms-2 inline-flex h-8 min-w-12 cursor-pointer items-center rounded-lg px-2 tabular-nums outline-none transition-colors hover:bg-accent-100 focus-visible:ring-2 focus-visible:ring-border-focus-ring";

export function Dashboard({
  name,
  today,
  month,
  readings,
}: {
  name: string;
  today: string;
  month: string;
  readings: Reading[];
}) {
  const router = useRouter();
  const [changingMonth, startMonthChange] = useTransition();

  // The content outlives `isOpen` so it stays put while the dialog animates out.
  const [form, setForm] = useState<{ key: number; draft: Draft }>();
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Reading>();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const todays = readings.filter(({ date }) => date === today);
  const monthly = readings.filter(({ date }) => date.startsWith(month));

  function openForm(draft: Draft) {
    setForm((previous) => ({ key: (previous?.key ?? 0) + 1, draft }));
    setFormOpen(true);
  }

  function openDelete(reading: Reading) {
    setFormOpen(false);
    setDeleting(reading);
    setDeleteOpen(true);
  }

  function showMonth(next: string) {
    startMonthChange(() => {
      router.push(
        next === today.slice(0, 7) ? "/dashboard" : `/dashboard?month=${next}`,
        { scroll: false },
      );
    });
  }

  const nextSlot =
    SLOTS.find(({ id }) => !todays.some(({ slot }) => slot === id)) ?? SLOTS[0];

  return (
    <>
      <section
        aria-label="Today"
        className="flex flex-col gap-5 rounded-3xl bg-brand p-6 text-text-white sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <h1 className="text-title-1-semibold break-words">Hello, {name}</h1>
          <p className="mt-1 text-headline-medium">
            {formatDate(today, { weekday: "long", day: "numeric", month: "long" })}
            {" · "}
            {todays.length} of {SLOTS.length} readings today
          </p>
        </div>
        <Button
          variant="secondary"
          leadingIcon={RiAddLine}
          className="shrink-0 border-transparent text-accent-700 focus-visible:ring-background-full focus-visible:ring-offset-brand"
          onClick={() => openForm({ date: today, slot: nextSlot.id })}
        >
          Add reading
        </Button>
      </section>

      <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SLOTS.map(({ id, label }) => {
          const reading = todays.find(({ slot }) => slot === id);
          return (
            <li
              key={id}
              className="flex min-h-34 flex-col justify-between rounded-3xl border border-border-button-default p-4"
            >
              <div className="flex h-8 items-center justify-between">
                <h2 className="text-body-medium text-text-secondary">{label}</h2>
                {reading && (
                  <div className="flex">
                    <Button
                      iconOnly
                      size="small"
                      variant="secondary"
                      className="border-transparent text-text-secondary shadow-none"
                      leadingIcon={RiPencilLine}
                      aria-label={`Edit ${label} reading`}
                      onClick={() => openForm(reading)}
                    />
                    <Button
                      iconOnly
                      size="small"
                      variant="secondary"
                      className="border-transparent text-text-secondary shadow-none"
                      leadingIcon={RiDeleteBinLine}
                      aria-label={`Delete ${label} reading`}
                      onClick={() => openDelete(reading)}
                    />
                  </div>
                )}
              </div>
              {reading ? (
                <p className="text-title-1-semibold text-text-primary">
                  <AnimatedNumber value={reading.value} />{" "}
                  <span className="text-body-regular text-text-secondary">mg/dl</span>
                </p>
              ) : (
                <Button
                  variant="ghost"
                  leadingIcon={RiAddLine}
                  aria-label={`Add ${label} reading`}
                  onClick={() => openForm({ date: today, slot: id })}
                >
                  Add
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="report" className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="report" className="text-title-2-semibold text-text-primary">
            Monthly report
          </h2>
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

        {monthly.length ? (
          <Report
            month={month}
            readings={monthly}
            onEdit={openForm}
          />
        ) : (
          <p className="mt-4 rounded-3xl border border-border-button-default px-6 py-14 text-center text-body-regular text-text-secondary">
            No readings for this month yet.
          </p>
        )}
      </section>

      {form && (
        <ReadingModal
          key={form.key}
          draft={form.draft}
          today={today}
          isOpen={formOpen}
          onOpenChange={setFormOpen}
          onDelete={openDelete}
          onSaved={(date) => {
            setFormOpen(false);
            // Show the month the reading went into.
            if (date !== today && !date.startsWith(month)) showMonth(date.slice(0, 7));
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          key={deleting.id}
          reading={deleting}
          isOpen={deleteOpen}
          onOpenChange={setDeleteOpen}
        />
      )}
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
          <h3 className="text-headline-medium text-text-primary">All readings</h3>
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
