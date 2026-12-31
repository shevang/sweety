"use client";

import { useState } from "react";
import { average, formatDate, type Reading } from "@/lib/readings";
import { cx } from "@/utils/cx";

const DAY = 24 * 60 * 60 * 1000;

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

  const oneMonth = from.slice(0, 7) === to.slice(0, 7);
  const byDate = new Map<string, Reading[]>();
  for (const reading of readings) {
    byDate.set(reading.date, [...(byDate.get(reading.date) ?? []), reading]);
  }
  // A longer report can begin well before the first reading. Leave that part out.
  const start = oneMonth ? from : [...byDate.keys()].sort()[0];
  const year = start.slice(0, 4) === to.slice(0, 4) ? undefined : "2-digit";
  const count = (Date.parse(to) - Date.parse(start)) / DAY + 1;
  const days = Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.parse(start) + index * DAY).toISOString().slice(0, 10);
    const taken = byDate.get(date) ?? [];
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
  const averages = days.flatMap(({ summary }) => (summary ? [summary.average] : []));
  const bottom = Math.floor((Math.min(...averages) - 10) / 50) * 50;
  const top = Math.max(Math.ceil((Math.max(...averages) + 10) / 50) * 50, bottom + 100);
  const step = top - bottom > 300 ? 100 : 50;
  const ticks: number[] = [];
  for (let tick = bottom; tick <= top; tick += step) ticks.push(tick);
  const y = (value: number) => ((value - bottom) / (top - bottom)) * 100;

  // One unit across per day. The line breaks at days without readings, rather
  // than suggesting values for them.
  const line = days
    .map(({ summary }, index) => {
      if (!summary) return "";
      const command = index > 0 && days[index - 1].summary ? "L" : "M";
      return `${command}${index + 0.5} ${100 - y(summary.average)}`;
    })
    .join("");
  // A day with no neighbours has no line to sit on, so it always gets a dot.
  const isAlone = (index: number) =>
    !days[index - 1]?.summary && !days[index + 1]?.summary;

  // Day numbers within a month; about five dates across anything longer.
  const labelEvery = Math.ceil(count / 5);
  const labelFor = (date: string, index: number) => {
    if (oneMonth) {
      return count <= 10 || index === 0 || (index + 1) % 5 === 0 ? index + 1 : null;
    }
    return index % labelEvery === Math.floor(labelEvery / 2)
      ? formatDate(date, { day: "numeric", month: "short", year })
      : null;
  };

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
                d={line}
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
