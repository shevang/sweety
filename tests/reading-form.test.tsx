// The "Add reading" form, used the way a person would, in a simulated browser.
import "./browser";
import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  AppRouterContext,
  type AppRouterInstance,
} from "next/dist/shared/lib/app-router-context.shared-runtime";
import { ReadingModal } from "../src/components/dashboard/reading-modal";

const TODAY = "2026-10-15";
const fetchMock = mock.method(globalThis, "fetch"); // Stands in for the API.
const refresh = mock.fn();
const onSaved = mock.fn();

beforeEach(() => {
  for (const { mock: calls } of [fetchMock, refresh, onSaved]) calls.resetCalls();
  render(
    <AppRouterContext.Provider value={{ refresh } as unknown as AppRouterInstance}>
      <ReadingModal
        draft={{ date: TODAY, slot: "fasting" }}
        today={TODAY}
        isOpen
        onOpenChange={() => {}}
        onSaved={onSaved}
        onDelete={() => {}}
      />
    </AppRouterContext.Provider>,
  );
});
afterEach(cleanup);

/** Types a value, if there is one, and presses the button. */
async function submit(value?: string) {
  const user = userEvent.setup();
  if (value) await user.type(screen.getByLabelText("Glucose value"), value);
  await user.click(screen.getByRole("button", { name: "Add reading" }));
}

test("an empty value shows a message and sends nothing", async () => {
  await submit();
  await screen.findByText("Please enter a glucose value.");
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("700 shows a message and sends nothing", async () => {
  await submit("700");
  await screen.findByText("Value must be between 40 and 600 mg/dl.");
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("a correct value is sent to the API", async () => {
  fetchMock.mock.mockImplementation(async () => new Response(null, { status: 201 }));
  await submit("95");
  await waitFor(() => assert.equal(onSaved.mock.callCount(), 1));

  const [url, options] = fetchMock.mock.calls[0].arguments;
  assert.equal(url, "/api/readings");
  assert.equal(options?.method, "POST");
  assert.deepEqual(JSON.parse(String(options?.body)), { date: TODAY, slot: "fasting", value: "95" });
  assert.equal(refresh.mock.callCount(), 1); // The page shows the new reading.
});

test("a message from the API appears in the form", async () => {
  const error = "You already have a Morning (fasting) reading for this date.";
  fetchMock.mock.mockImplementation(async () =>
    Response.json({ errors: { slot: error } }, { status: 409 }),
  );
  await submit("95");
  await screen.findByText(error);
  assert.equal(onSaved.mock.callCount(), 0);
});
