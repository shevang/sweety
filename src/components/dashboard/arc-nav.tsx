import { RiAddLine, RiAlarmLine, RiBarChartBoxLine } from "@remixicon/react";
import Link from "next/link";
import { cx } from "@/utils/cx";

// Geometry, in px: a half ring centred on the bottom edge of a 340 x 176 box.
const side =
  "group pointer-events-auto absolute top-[70px] flex w-[76px] cursor-pointer flex-col items-center gap-1.5 outline-none";
const sideCircle =
  "flex size-12 items-center justify-center rounded-full border border-accent-200 bg-background-full text-brand shadow-sm transition-transform duration-150 group-hover:scale-105 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-border-focus-ring group-focus-visible:ring-offset-2 motion-reduce:transition-none";
const sideLabel = "w-14 text-center text-caption-1-semibold text-text-primary";

/** The home screen's main actions, on an arc along the bottom. */
export function ArcNav({
  onAdd,
  onSetReminder,
}: {
  onAdd: () => void;
  onSetReminder: () => void;
}) {
  return (
    <nav
      aria-label="Main actions"
      className="pointer-events-none fixed bottom-0 left-1/2 z-20 h-44 w-[340px] -translate-x-1/2"
    >
      <svg
        aria-hidden
        viewBox="0 0 340 176"
        className="absolute inset-0 drop-shadow-[0_-2px_8px_rgb(0_0_0/0.08)]"
      >
        <path
          d="M46 176 A124 124 0 0 1 294 176"
          fill="none"
          strokeWidth="68"
          className="stroke-accent-100"
        />
      </svg>
      <Link href="/dashboard/reports" className={cx(side, "left-[14px]")}>
        <span className={cx(sideCircle, "translate-x-4")}>
          <RiBarChartBoxLine className="size-6" aria-hidden />
        </span>
        <span className={sideLabel}>View reports</span>
      </Link>
      <button
        type="button"
        aria-label="Add reading"
        onClick={onAdd}
        className="pointer-events-auto absolute left-1/2 top-4 flex size-[72px] -translate-x-1/2 cursor-pointer items-center justify-center rounded-full bg-brand text-text-white shadow-md outline-none ring-4 ring-background-full transition-[scale,background-color] duration-150 hover:bg-brand-dark focus-visible:ring-accent-950 active:scale-95 motion-reduce:transition-none"
      >
        <RiAddLine className="size-9" aria-hidden />
      </button>
      <button
        type="button"
        onClick={onSetReminder}
        className={cx(side, "right-[14px]")}
      >
        <span className={cx(sideCircle, "-translate-x-4")}>
          <RiAlarmLine className="size-6" aria-hidden />
        </span>
        <span className={sideLabel}>Set reminder</span>
      </button>
    </nav>
  );
}
