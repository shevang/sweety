// Shared by the browser and the server, so both apply the same rules.

export const SLOTS = [
  { id: "fasting", label: "Morning (fasting)" },
  { id: "breakfast", label: "After breakfast" },
  { id: "lunch", label: "After lunch" },
  { id: "dinner", label: "After dinner" },
] as const;

export type SlotId = (typeof SLOTS)[number]["id"];

export type Reading = {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  slot: SlotId;
  /** mg/dl */
  value: number;
};

export type ReadingInput = { date: string; slot: string; value: string };

export type ReadingErrors = Partial<
  Record<"date" | "slot" | "value" | "form", string>
>;

export const MAX_PER_DAY = SLOTS.length;
export const MAX_PER_DAY_ERROR = `You can add only ${MAX_PER_DAY} readings per day.`;

export function isSlot(slot: string): slot is SlotId {
  return SLOTS.some(({ id }) => id === slot);
}

export function slotLabel(slot: SlotId) {
  return SLOTS.find(({ id }) => id === slot)!.label;
}

export function duplicateError(slot: SlotId) {
  const label = slotLabel(slot);
  return `You already have ${label.startsWith("A") ? "an" : "a"} ${label} reading for this date.`;
}

function isRealDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

/** Every rule that doesn't need the database. `today` is the user's own date. */
export function validateReading(
  { date, slot, value }: ReadingInput,
  today: string,
): ReadingErrors {
  const errors: ReadingErrors = {};

  if (!isRealDate(date)) errors.date = "Please choose a date.";
  else if (date > today) errors.date = "Date cannot be in the future.";

  if (!isSlot(slot)) errors.slot = "Please choose a time slot.";

  const trimmed = value.trim();
  if (!trimmed) {
    errors.value = "Please enter a glucose value.";
  } else if (!/^\d+$/.test(trimmed) || +trimmed < 40 || +trimmed > 600) {
    errors.value =
      +trimmed >= 40 && +trimmed <= 600
        ? "Value must be a whole number between 40 and 600 mg/dl."
        : "Value must be between 40 and 600 mg/dl.";
  }

  return errors;
}

/** The calendar date right now in a time zone, as YYYY-MM-DD. */
export function todayIn(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  // UTC on both sides, so a plain calendar date never shifts by a day.
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

export function shiftMonth(month: string, by: number) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7);
}

export function daysInMonth(month: string) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index, 0)).getUTCDate();
}

export function average(values: number[]) {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}
