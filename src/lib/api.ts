import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Doctor, Patient, User } from "@shared/people";
import type { Reading } from "@shared/readings";
import type { Reminder } from "@shared/reminders";
import type { Report } from "@shared/reports";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:4000";

/** Gets something from the Express API, as the user who is asking for the page. */
async function get<T>(path: string): Promise<{ status: number; body: T | null }> {
  const response = await fetch(new URL(path, API_URL), {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
  });
  if (response.status >= 500) throw new Error(`The API answered ${response.status} for ${path}.`);
  return {
    status: response.status,
    body: response.ok ? ((await response.json()) as T) : null,
  };
}

/** For pages: anyone who may not see `path` is sent to a page they can see. */
async function getOrLeave<T>(path: string): Promise<T> {
  const { status, body } = await get<T>(path);
  if (status === 401) redirect("/login");
  if (status === 403) redirect("/dashboard");
  if (!body) notFound();
  return body;
}

/** The signed-in user and the date it is for them, or null. Asked once per page. */
export const getMe = cache(
  async () => (await get<{ user: User; today: string }>("/auth/me")).body,
);

/** A patient's readings on one day, and the reminders that are on. */
export const getDay = cache(async (date: string) => {
  const [readings, reminders] = await Promise.all([
    getOrLeave<{ data: Reading[] }>(`/readings?date=${date}`),
    getOrLeave<{ data: Reminder[] }>("/reminders"),
  ]);
  return { readings: readings.data, reminders: reminders.data };
});

type Search = { [key: string]: string | string[] | undefined };

function reportQuery({ type, date }: Search) {
  const query = new URLSearchParams();
  if (typeof type === "string") query.set("type", type);
  if (typeof date === "string") query.set("date", date);
  return query;
}

export const getReport = (search: Search) =>
  getOrLeave<Report>(`/reports?${reportQuery(search)}`);

export const getPatientReport = (patientId: string, search: Search) =>
  getOrLeave<Report>(
    `/patients/${encodeURIComponent(patientId)}/reports?${reportQuery(search)}`,
  );

export const getDoctors = async () => (await getOrLeave<{ data: Doctor[] }>("/doctors")).data;

export const getPatients = async () => (await getOrLeave<{ data: Patient[] }>("/patients")).data;
