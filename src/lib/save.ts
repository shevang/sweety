// Everything the browser sends to the Express API. next.config.ts passes /api on to it.
import type { ReadingErrors, ReadingInput } from "@shared/readings";
import type { Reminder } from "@shared/reminders";

const UNAVAILABLE = "Something went wrong. Please try again in a moment.";
const OFFLINE = "Couldn't reach the server. Please try again.";

type Problem = { status: number; error: string; errors?: ReadingErrors };

/** Returns what went wrong, or null when it worked. */
async function send(method: string, path: string, body?: unknown): Promise<Problem | null> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { status: 0, error: OFFLINE };
  }
  if (response.ok) return null;
  const answer = await response.json().catch(() => null);
  return {
    status: response.status,
    error: answer?.error ?? UNAVAILABLE,
    errors: answer?.errors,
  };
}

/** The same, for someone signed in. If they no longer are, they go to sign in. */
async function sendSignedIn(method: string, path: string, body?: unknown) {
  const problem = await send(method, path, body);
  if (problem?.status === 401) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load, so nothing stays in memory
    window.location.assign("/login");
    return new Promise<never>(() => {}); // The page is about to go away.
  }
  return problem;
}

const errorOf = async (sent: Promise<Problem | null>) => (await sent)?.error ?? null;

export const signUp = (account: {
  name: string;
  email: string;
  password: string;
  role: string;
}) => errorOf(send("POST", "/auth/signup", account));

export const signIn = (account: { email: string; password: string }) =>
  errorOf(send("POST", "/auth/login", account));

export const signOut = () => errorOf(send("POST", "/auth/logout"));

/** Adds a reading, or changes the one with `id`. Returns null when saved. */
export async function saveReading(
  input: ReadingInput,
  id?: string,
): Promise<ReadingErrors | null> {
  const problem = id
    ? await sendSignedIn("PUT", `/readings/${id}`, input)
    : await sendSignedIn("POST", "/readings", input);
  return problem && (problem.errors ?? { form: problem.error });
}

// These return an error message, or null when done.

export const deleteReading = (id: string) => errorOf(sendSignedIn("DELETE", `/readings/${id}`));

export const saveReminders = (reminders: Reminder[]) =>
  errorOf(sendSignedIn("PUT", "/reminders", reminders));

export const addDoctor = (email: string, dateOfBirth: string) =>
  errorOf(sendSignedIn("POST", "/doctors", { email, dateOfBirth }));

export const removeDoctor = (id: string) => errorOf(sendSignedIn("DELETE", `/doctors/${id}`));

export const saveBirthDate = (dateOfBirth: string) =>
  errorOf(sendSignedIn("PUT", "/doctors/date-of-birth", { dateOfBirth }));
