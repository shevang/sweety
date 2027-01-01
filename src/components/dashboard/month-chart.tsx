"use client";

import { useState } from "react";
import { dailyAverages } from "@shared/daily-averages";
import { formatDate, type Reading } from "@shared/readings";
import { cx } from "@/utils/cx";

/** A line of each day's average. The table has every value. */
export function MonthChart({
  from,
  to,
  readings,
}: {
  from: string;
  to: string;
  readings: Reading[];
}) {
  const [active, setActive] = useState<number | null>(null);

  const { oneMonth, year, count, days, ticks, y, line, isAlone, labelEvery, labelFor } =
    dailyAverages({ from, to, readings });
  const shown = active === null ? null : days[active];

  return (
    <figure>
      <figcaption>
        <h3 className="text-headline-medium text-text-primary">Daily average</h3>
        <p className="mt-1 text-body-regular text-text-secondary">
          In mg/dl.
        </p>
      </figcaption>
      <div aria-hidden className="mt-6 flex gap-2">
        <div className="relative h-52 w-8 text-caption-1-regular text-text-secondary tabular-nums">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute end-0 translate-y-1/2"
              style={{ bottom: `${y(tick)}%` }}
            >
              {tick}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-52" onPointerLeave={() => setActive(null)}>
            {ticks.map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 border-t border-separator-border"
                style={{ bottom: `${y(tick)}%` }}
              />
            ))}
            <svg
              viewBox={`0 0 ${count} 100`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              <path
                d={line(count, 100)}
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-brand"
              />
            </svg>
            <div className="absolute inset-0 flex">
              {days.map(({ date, summary }, index) => (
                <div
                  key={date}
                  data-day={date}
                  className="relative flex-1"
                  onPointerEnter={() => setActive(summary ? index : null)}
                  onPointerDown={() => setActive(summary ? index : null)}
                >
                  {summary && active === index && (
                    <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-brand-soft-border" />
                  )}
                  {summary && (active === index || isAlone(index)) && (
                    <div
                      className="absolute left-1/2 size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-brand ring-2 ring-background-full"
                      style={{ bottom: `${y(summary.average)}%` }}
                    />
                  )}
                </div>
              ))}
            </div>
            {shown?.summary && active !== null && (
              <div
                className={cx(
                  "pointer-events-none absolute top-0 z-10 rounded-xl border border-border-button-default bg-background-full px-3 py-2 shadow-md",
                  active < count / 2 ? "ms-2" : "me-2",
                )}
                style={
                  active < count / 2
                    ? { left: `${((active + 1) / count) * 100}%` }
                    : { right: `${((count - active) / count) * 100}%` }
                }
              >
                <p className="whitespace-nowrap text-body-semibold text-text-primary">
                  {shown.summary.average.toFixed(1)} mg/dl average
                </p>
                <p className="whitespace-nowrap text-caption-1-regular text-text-secondary">
                  {formatDate(shown.date, { day: "numeric", month: "short", year })} ·{" "}
                  {shown.summary.low} to {shown.summary.high} · {shown.summary.count} of 4
                </p>
              </div>
            )}
          </div>
          <div className="mt-2 flex h-4 text-caption-1-regular text-text-secondary tabular-nums">
            {days.map(({ date }, index) => (
              <span key={date} className="relative flex-1">
                <span
                  className={cx(
                    "absolute left-1/2 -translate-x-1/2 whitespace-nowrap",
                    // Phones only have room for every other date.
                    !oneMonth && Math.floor(index / labelEvery) % 2 === 1 && "max-sm:hidden",
                  )}
                >
                  {labelFor(date, index)}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
