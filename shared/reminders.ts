import { isSlot, type SlotId } from "./readings";

/** A reminder that is on. `time` is HH:MM, 24 hour, in the user's time zone. */
export type Reminder = { slot: SlotId; time: string };

export const DEFAULT_TIMES: Record<SlotId, string> = {
  fasting: "07:00",
  breakfast: "10:00",
  lunch: "15:00",
  dinner: "21:00",
};

/** Checks untrusted input: known slots, real times, no slot twice. */
export function parseReminders(input: unknown): Reminder[] | null {
  if (!Array.isArray(input)) return null;
  const reminders: Reminder[] = [];
  for (const item of input) {
    const slot = String(item?.slot);
    const time = String(item?.time);
    if (!isSlot(slot) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
    if (reminders.some((reminder) => reminder.slot === slot)) return null;
    reminders.push({ slot, time });
  }
  return reminders;
}

export function minutesOf(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
