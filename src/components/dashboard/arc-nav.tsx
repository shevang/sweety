"use client";

import { RiAddLine, RiAlarmLine, RiBarChartBoxLine } from "@remixicon/react";
import Link from "next/link";
import { Focusable } from "react-aria-components";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { cx } from "@/utils/cx";

// Geometry, in px: a half ring of radius 100 centred on the bottom edge of a
// 268 x 140 box. All three circles are centred on the ring: the big one at the
// top, the side ones 30 degrees up from each end (87 across, 50 up).
const circle =
  "pointer-events-auto absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none active:scale-95 motion-reduce:transition-none";
const side =
  "top-[90px] size-11 border border-brand-soft-border bg-background-full text-brand shadow-sm transition-[scale] duration-150 hover:scale-105 focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2";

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
      className="pointer-events-none fixed bottom-0 left-1/2 z-20 h-[140px] w-[268px] -translate-x-1/2"
    >
      <svg
        aria-hidden
        viewBox="0 0 268 140"
        className="absolute inset-0 drop-shadow-[0_-2px_8px_rgb(0_0_0/0.08)]"
      >
        <path
          d="M34 140 A100 100 0 0 1 234 140"
          fill="none"
          strokeWidth="52"
          className="stroke-brand-soft-hover"
        />
      </svg>
      <TooltipTrigger>
        <Focusable>
          <Link
            href="/dashboard/reports"
            aria-label="View reports"
            className={cx(circle, side, "left-[47px]")}
          >
            <RiBarChartBoxLine className="size-5" aria-hidden />
          </Link>
        </Focusable>
        <Tooltip>View reports</Tooltip>
      </TooltipTrigger>
      <button
        type="button"
        aria-label="Add reading"
        onClick={onAdd}
        className={cx(
          circle,
          "left-1/2 top-10 size-15 bg-brand text-text-white shadow-md ring-4 ring-background-full transition-[scale,background-color] duration-150 hover:bg-brand-dark focus-visible:ring-text-primary",
        )}
      >
        <RiAddLine className="size-8" aria-hidden />
      </button>
      <TooltipTrigger>
        <Focusable>
          <button
            type="button"
            aria-label="Set reminder"
            onClick={onSetReminder}
            className={cx(circle, side, "left-[221px]")}
          >
            <RiAlarmLine className="size-5" aria-hidden />
          </button>
        </Focusable>
        <Tooltip>Set reminder</Tooltip>
      </TooltipTrigger>
    </nav>
  );
}
