// Shared by the browser and the server.
import { average, formatDate, isRealDate, type Reading } from "./readings";

export const REPORTS = [
  { id: "daily", label: "Daily" },
  { id: "month-to-date", label: "Month-to-date" },
  { id: "monthly", label: "Monthly" },
] as const;

export type ReportType = (typeof REPORTS)[number]["id"];

/** Which report to show, and the date it is based on (YYYY-MM-DD). */
export type ReportChoice = { type: ReportType; date: string };

export const EARLIEST = "2000-01-01";

/** Reads a choice from the URL. Anything missing or invalid gets a default. */
export function parseReportChoice(
  { type, date }: { type?: unknown; date?: unknown },
  today: string,
): ReportChoice {
  return {
    type: REPORTS.find(({ id }) => id === type)?.id ?? "month-to-date",
    date:
      typeof date === "string" && isRealDate(date) && date >= EARLIEST && date <= today
        ? date
        : today,
  };
}

/** `path` is the page the report is on: a doctor sees it on their patient's page. */
export function reportHref({ type, date }: ReportChoice, path = "/dashboard/reports") {
  return `${path}?type=${type}&date=${date}`;
}

/** The first and last day a report covers. */
export function reportRange({ type, date }: ReportChoice, today: string) {
  if (type === "daily") return { from: date, to: date };
  if (type === "month-to-date") {
    // A date in an earlier month starts the report, which then runs up to today.
    return date.slice(0, 7) === today.slice(0, 7)
      ? { from: `${date.slice(0, 7)}-01`, to: date }
      : { from: date, to: today };
  }
  // The whole month the selected date is in.
  const [year, month] = date.split("-").map(Number);
  return { from: isoDate(year, month - 1, 1), to: isoDate(year, month, 0) };
}

/** "15 Oct 2026", "1 Oct – 15 Oct 2026" or "26 May 2025 – 15 Oct 2026". */
export function formatRange({ from, to }: { from: string; to: string }) {
  const end = formatDate(to, { day: "numeric", month: "short", year: "numeric" });
  if (from === to) return end;
  const year = from.slice(0, 4) === to.slice(0, 4) ? undefined : "numeric";
  return `${formatDate(from, { day: "numeric", month: "short", year })} – ${end}`;
}

/** The numbers at the top of a report. Needs at least one reading. */
export function reportStats(readings: Reading[]) {
  const values = readings.map(({ value }) => value);
  return [
    { label: "Average", value: average(values), decimals: 1, unit: "mg/dl" },
    { label: "Lowest", value: Math.min(...values), unit: "mg/dl" },
    { label: "Highest", value: Math.max(...values), unit: "mg/dl" },
    { label: "Readings", value: values.length },
  ];
}

/** One step back or forward: a day for the daily report, otherwise a month. */
export function shiftReportDate({ type, date }: ReportChoice, by: 1 | -1, today: string) {
  const [year, month, day] = date.split("-").map(Number);
  return type === "daily"
    ? withinLimits(isoDate(year, month - 1, day + by), today)
    : moveToMonth(date, isoDate(year, month - 1 + by, 1).slice(0, 7), today);
}

/** The same day in another month (YYYY-MM), or its last day if it is shorter. */
export function moveToMonth(date: string, to: string, today: string) {
  const [year, month] = to.split("-").map(Number);
  const lastDay = isoDate(year, month, 0);
  const sameDay = `${to}-${date.slice(8)}`;
  return withinLimits(sameDay < lastDay ? sameDay : lastDay, today);
}

function withinLimits(date: string, today: string) {
  if (date > today) return today;
  return date < EARLIEST ? EARLIEST : date;
}

/** `month` counts from 0. Out-of-range days and months roll over. */
function isoDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}
