"use client";
// Adapted from beui.dev/components/motion/number: screen readers get the real
// value, not the frames in between.

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function AnimatedNumber({
  value,
  decimals = 0,
}: {
  value: number;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const controls = animate(from.current, value, {
      duration: reduce ? 0 : 0.7,
      ease: EASE_OUT,
      onUpdate: (frame) => {
        node.textContent = frame.toFixed(decimals);
      },
    });
    from.current = value;
    return () => {
      controls.stop();
      node.textContent = value.toFixed(decimals);
    };
  }, [value, decimals, reduce]);

  return (
    <span className="tabular-nums">
      <span className="sr-only">{value.toFixed(decimals)}</span>
      <span ref={ref} aria-hidden>
        {value.toFixed(decimals)}
      </span>
    </span>
  );
}
