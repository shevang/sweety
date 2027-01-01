"use client";

import { RiDownloadLine } from "@remixicon/react";
import { useState } from "react";
import { Button } from "@/components/base/buttons/button";

/** Saves the report at `href` as a PDF. */
export function DownloadReport({ href, disabled }: { href: string; disabled?: boolean }) {
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setPreparing(true);
    setError("");
    try {
      const response = await fetch(href);
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(body?.error ?? "The PDF could not be made. Please try again.");
        return;
      }
      const name = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = name?.[1] ?? "sweety-report.pdf";
      link.click();
      // Some browsers only start reading the file after the click is over.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setError("The PDF could not be downloaded. Check your connection and try again.");
    } finally {
      setPreparing(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button
        variant="secondary"
        leadingIcon={RiDownloadLine}
        disabled={disabled || preparing}
        onClick={download}
      >
        {preparing ? "Preparing PDF…" : "Download PDF"}
      </Button>
      <p role="alert" className="text-body-regular text-text-error-primary empty:hidden">
        {error}
      </p>
    </div>
  );
}
