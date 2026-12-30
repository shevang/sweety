"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Tells the server the user's time zone, so "today" is their today. */
export function TimeZoneSync() {
  const router = useRouter();

  useEffect(() => {
    const cookie = `tz=${encodeURIComponent(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    )}`;
    if (document.cookie.split("; ").includes(cookie)) return;
    document.cookie = `${cookie}; path=/; max-age=31536000; samesite=lax`;
    if (document.cookie.split("; ").includes(cookie)) router.refresh();
  }, [router]);

  return null;
}
