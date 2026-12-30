// Shared by the browser and the server.
import { formatDate, isRealDate } from "./readings";

export const REPORTS = [
  { id: "daily", label: "Daily" },
  { id: "month-to-date", label: "Month-to-date" },
  { id: "monthly", label: "Monthly" },
] as const;

export type ReportType = (typeof REPORTS)[number]["id"];

/** Which report to show, and the date it is based on (YYYY-MM-DD). */
export type ReportChoice = { type: ReportType; date: string };

const EARLIEST = "2000-01-01";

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

export function reportHref({ type, date }: ReportChoice) {
  return `/dashboard/reports?type=${type}&date=${date}`;
}

/** The first and last day a report covers. */
export function reportRange({ type, date }: ReportChoice) {
  if (type === "daily") return { from: date, to: date };
  if (type === "month-to-date") return { from: `${date.slice(0, 7)}-01`, to: date };
  // The whole month before the selected date.
  const [year, month] = date.split("-").map(Number);
  return { from: isoDate(year, month - 2, 1), to: isoDate(year, month - 1, 0) };
}

/** "15 Oct 2026", or "1 Oct – 15 Oct 2026". */
export function formatRange({ from, to }: { from: string; to: string }) {
  const end = formatDate(to, { day: "numeric", month: "short", year: "numeric" });
  if (from === to) return end;
  return `${formatDate(from, { day: "numeric", month: "short" })} – ${end}`;
}

/** One step back or forward: a day for the daily report, otherwise a month. */
export function shiftReportDate({ type, date }: ReportChoice, by: 1 | -1, today: string) {
  const [year, month, day] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + by, 0)).getUTCDate();
  const next =
    type === "daily"
      ? isoDate(year, month - 1, day + by)
      : isoDate(year, month - 1 + by, Math.min(day, lastDay));
  if (next > today) return today;
  return next < EARLIEST ? EARLIEST : next;
}

/** `month` counts from 0. Out-of-range days and months roll over. */
function isoDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}
