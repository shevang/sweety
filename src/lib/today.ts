import "server-only";
import { cookies } from "next/headers";
import { todayIn } from "./readings";

/** Today for this user. The browser stores its time zone in a cookie. */
export async function getToday() {
  const timeZone = (await cookies()).get("tz")?.value;
  try {
    return todayIn(timeZone ? decodeURIComponent(timeZone) : "UTC");
  } catch {
    return todayIn("UTC");
  }
}
