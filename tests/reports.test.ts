// Which days a report covers, and its numbers. No database needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Reading } from "../shared/readings";
import { reportRange, reportStats } from "../shared/reports";

test("daily: only the selected date", () => {
  assert.deepEqual(reportRange({ type: "daily", date: "2026-10-15" }), {
    from: "2026-10-15",
    to: "2026-10-15",
  });
});

test("month-to-date: the 1st of the month to the selected date", () => {
  assert.deepEqual(reportRange({ type: "month-to-date", date: "2026-10-15" }), {
    from: "2026-10-01",
    to: "2026-10-15",
  });
});

test("monthly: the whole previous month", () => {
  assert.deepEqual(reportRange({ type: "monthly", date: "2026-10-15" }), {
    from: "2026-09-01",
    to: "2026-09-30",
  });
});

test("monthly: January goes back to December of the year before", () => {
  assert.deepEqual(reportRange({ type: "monthly", date: "2027-01-31" }), {
    from: "2026-12-01",
    to: "2026-12-31",
  });
});

test("monthly: February has 29 days in a leap year", () => {
  assert.equal(reportRange({ type: "monthly", date: "2028-03-31" }).to, "2028-02-29");
  assert.equal(reportRange({ type: "monthly", date: "2027-03-31" }).to, "2027-02-28");
});

test("the average has one decimal, with the lowest, highest and count", () => {
  const readings = [90, 100, 101].map(
    (value, i): Reading => ({ id: String(i), date: "2026-10-15", slot: "fasting", value }),
  );
  const numbers = reportStats(readings).map(({ label, value }) => [label, value]);
  assert.deepEqual(Object.fromEntries(numbers), {
    Average: 97, // 291 / 3
    Lowest: 90,
    Highest: 101,
    Readings: 3,
  });
  assert.equal(reportStats(readings.slice(1))[0].value, 100.5);
});
