"use client";

import { useState } from "react";
import { average, daysInMonth, formatDate, type Reading } from "@/lib/readings";
import { cx } from "@/utils/cx";

/** Daily range (bar) and daily average (dot). The table below has every value. */
export function MonthChart({
  month,
  readings,
}: {
  month: string;
  readings: Reading[];
}) {
  const [active, setActive] = useState<number | null>(null);

  const values = readings.map(({ value }) => value);
  const bottom = Math.floor((Math.min(...values) - 10) / 50) * 50;
  const top = Math.max(Math.ceil((Math.max(...values) + 10) / 50) * 50, bottom + 100);
  const step = top - bottom > 300 ? 100 : 50;
  const ticks: number[] = [];
  for (let tick = bottom; tick <= top; tick += step) ticks.push(tick);
  const y = (value: number) => ((value - bottom) / (top - bottom)) * 100;

  const count = daysInMonth(month);
  const days = Array.from({ length: count }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, "0")}`;
    const taken = readings.filter((reading) => reading.date === date);
    if (!taken.length) return { date, summary: null };
    const dayValues = taken.map(({ value }) => value);
    return {
      date,
      summary: {
        low: Math.min(...dayValues),
        high: Math.max(...dayValues),
        average: average(dayValues),
        count: taken.length,
      },
    };
  });
  const shown = active === null ? null : days[active];

  return (
    <figure>
      <figcaption>
        <h2 className="text-headline-medium text-text-primary">Daily average</h2>
        <p className="mt-1 text-body-regular text-text-secondary">
          Dot: the day&apos;s average. Bar: lowest to highest. In mg/dl.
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
            <div className="absolute inset-0 flex">
              {days.map(({ date, summary }, index) => (
                <div
                  key={date}
                  data-day={date}
                  className={cx(
                    "relative flex-1 rounded-sm",
                    summary && active === index && "bg-accent-50",
                  )}
                  onPointerEnter={() => setActive(summary ? index : null)}
                  onPointerDown={() => setActive(summary ? index : null)}
                >
                  {summary && (
                    <>
                      <div
                        className="absolute left-1/2 w-1.5 -translate-x-1/2 rounded-full bg-accent-200"
                        style={{
                          bottom: `${y(summary.low)}%`,
                          height: `${y(summary.high) - y(summary.low)}%`,
                        }}
                      />
                      <div
                        className="absolute left-1/2 size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-brand ring-2 ring-background-full sm:size-2.5"
                        style={{ bottom: `${y(summary.average)}%` }}
                      />
                    </>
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
                  {shown.summary.average} mg/dl average
                </p>
                <p className="whitespace-nowrap text-caption-1-regular text-text-secondary">
                  {formatDate(shown.date, { day: "numeric", month: "short" })} ·{" "}
                  {shown.summary.low} to {shown.summary.high} · {shown.summary.count} of 4
                </p>
              </div>
            )}
          </div>
          <div className="mt-2 flex h-4 text-caption-1-regular text-text-secondary tabular-nums">
            {days.map(({ date }, index) => (
              <span key={date} className="relative flex-1">
                {(index === 0 || (index + 1) % 5 === 0) && (
                  <span className="absolute left-1/2 -translate-x-1/2">{index + 1}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
