// The rules every reading must follow. No database needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { validateReading } from "../shared/readings";

const TODAY = "2026-10-15";
const validate = (change: { date?: string; slot?: string; value?: string }) =>
  validateReading({ date: TODAY, slot: "fasting", value: "95", ...change }, TODAY);

test("a correct reading has no errors", () => {
  assert.deepEqual(validate({}), {});
});

test("40 and 600 are allowed", () => {
  assert.deepEqual(validate({ value: "40" }), {});
  assert.deepEqual(validate({ value: "600" }), {});
});

test("39 and 601 are rejected", () => {
  const error = { value: "Value must be between 40 and 600 mg/dl." };
  assert.deepEqual(validate({ value: "39" }), error);
  assert.deepEqual(validate({ value: "601" }), error);
});

test("the value is required", () => {
  assert.equal(validate({ value: "" }).value, "Please enter a glucose value.");
  assert.equal(validate({ value: "   " }).value, "Please enter a glucose value.");
});

test("the value must be a whole number", () => {
  assert.equal(
    validate({ value: "95.5" }).value,
    "Value must be a whole number between 40 and 600 mg/dl.",
  );
  assert.ok(validate({ value: "abc" }).value);
});

test("the date can be today or earlier, but not in the future", () => {
  assert.deepEqual(validate({ date: "2026-10-14" }), {});
  assert.equal(validate({ date: "2026-10-16" }).date, "Date cannot be in the future.");
});

test("the date must be a real one", () => {
  assert.equal(validate({ date: "2026-02-30" }).date, "Please choose a date.");
  assert.equal(validate({ date: "" }).date, "Please choose a date.");
});

test("the time slot must be one of the four", () => {
  assert.equal(validate({ slot: "midnight" }).slot, "Please choose a time slot.");
});
