"use client";

import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/buttons/button";
import { hintTextClassName } from "@/components/base/input/hint-text";
import { Input } from "@/components/base/input/input";

const arrow =
  "flex w-11 cursor-pointer items-center justify-center text-brand outline-none transition-colors hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:text-foreground-icon-quaternary disabled:hover:bg-transparent";

/** "< 3 of 10 >" in one box, and a field for jumping straight to a page. */
export function Pager({
  page,
  totalPages,
  onChange,
  "aria-label": ariaLabel,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  "aria-label": string;
}) {
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string>();

  function jump(event: FormEvent) {
    event.preventDefault();
    const next = /^\d+$/.test(target.trim()) ? Number(target) : 0;
    if (next < 1 || next > totalPages) {
      setError(`Enter a page from 1 to ${totalPages}.`);
      return;
    }
    setTarget("");
    setError(undefined);
    if (next !== page) onChange(next);
  }

  return (
    <nav aria-label={ariaLabel} className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <div className="flex h-10 divide-x divide-separator-border overflow-hidden rounded-lg border border-border-button-default bg-background-full shadow-sm">
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
            className={arrow}
          >
            <RiArrowLeftSLine className="size-6" aria-hidden />
          </button>
          <span
            aria-live="polite"
            className="flex min-w-24 items-center justify-center px-4 text-body-semibold text-text-primary uppercase tabular-nums"
          >
            {page} of {totalPages}
          </span>
          <button
            type="button"
            aria-label="Next page"
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1)}
            className={arrow}
          >
            <RiArrowRightSLine className="size-6" aria-hidden />
          </button>
        </div>

        <form onSubmit={jump} noValidate className="flex items-center gap-2">
          <span aria-hidden className="text-body-medium text-text-secondary">
            Go to
          </span>
          <Input
            aria-label="Go to page"
            inputMode="numeric"
            autoComplete="off"
            className="w-16"
            value={target}
            onChange={(next) => {
              setTarget(next);
              setError(undefined);
            }}
            isInvalid={Boolean(error)}
            fieldClassName={
              error
                ? undefined
                : "border border-border-button-default bg-background-primary-default focus-within:border-brand focus-within:ring-0"
            }
          />
          <Button type="submit" variant="secondary">
            Go
          </Button>
        </form>
      </div>
      {error && (
        <p role="alert" className={hintTextClassName(true)}>
          {error}
        </p>
      )}
    </nav>
  );
}
