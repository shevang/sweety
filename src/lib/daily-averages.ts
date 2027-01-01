// What the line chart shows, for both the page and the PDF.
import { average, formatDate, type Reading } from "./readings";

const DAY = 24 * 60 * 60 * 1000;

export function dailyAverages({
  from,
  to,
  readings,
}: {
  from: string;
  to: string;
  readings: Reading[];
}) {
  const oneMonth = from.slice(0, 7) === to.slice(0, 7);
  const byDate = new Map<string, Reading[]>();
  for (const reading of readings) {
    const sameDay = byDate.get(reading.date);
    if (sameDay) sameDay.push(reading);
    else byDate.set(reading.date, [reading]);
  }
  // A longer report can begin well before the first reading. Leave that part out.
  const start = oneMonth ? from : [...byDate.keys()].sort()[0];
  const year = start.slice(0, 4) === to.slice(0, 4) ? undefined : ("2-digit" as const);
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
  /** How far up the chart a value is, in percent. */
  const y = (value: number) => ((value - bottom) / (top - bottom)) * 100;

  /**
   * The line as an SVG path. It breaks at days without readings, rather than
   * suggesting values for them.
   */
  const line = (width: number, height: number) =>
    days
      .map(({ summary }, index) => {
        if (!summary) return "";
        const command = index > 0 && days[index - 1].summary ? "L" : "M";
        const across = ((index + 0.5) / count) * width;
        return `${command}${across} ${(1 - y(summary.average) / 100) * height}`;
      })
      .join("");
  /** A day with no neighbours has no line to sit on, so it always gets a dot. */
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

  return { oneMonth, year, count, days, ticks, y, line, isAlone, labelEvery, labelFor };
}
