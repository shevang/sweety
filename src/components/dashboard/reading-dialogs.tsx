"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Reading } from "@/lib/readings";
import { parseReportChoice, reportHref, reportRange } from "@/lib/reports";
import { DeleteDialog, ReadingModal, type Draft } from "./reading-modal";

type ReadingDialogs = {
  /** `today` is the user's own date, from the server. */
  openForm: (draft: Draft, today: string) => void;
  openDelete: (reading: Reading) => void;
};

const ReadingDialogsContext = createContext<ReadingDialogs | null>(null);

export function useReadingDialogs() {
  const dialogs = useContext(ReadingDialogsContext);
  if (!dialogs) throw new Error("ReadingDialogsProvider is missing");
  return dialogs;
}

export function ReadingDialogsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  // The content outlives `isOpen` so it stays put while the dialog animates out.
  const [form, setForm] = useState<{ key: number; draft: Draft; today: string }>();
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Reading>();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const dialogs = useMemo<ReadingDialogs>(
    () => ({
      openForm(draft, today) {
        setForm((previous) => ({ key: (previous?.key ?? 0) + 1, draft, today }));
        setFormOpen(true);
      },
      openDelete(reading) {
        setFormOpen(false);
        setDeleting(reading);
        setDeleteOpen(true);
      },
    }),
    [],
  );

  /** If the reading isn't on the page being viewed, go to where it is. */
  function showSaved(date: string, today: string) {
    const { pathname, search } = window.location;
    const params = Object.fromEntries(new URLSearchParams(search));
    const { from, to } =
      pathname === "/dashboard"
        ? { from: today, to: today }
        : reportRange(parseReportChoice(params, today), today);
    if (date < from || date > to) router.push(reportHref({ type: "daily", date }));
  }

  return (
    <ReadingDialogsContext value={dialogs}>
      {children}
      {form && (
        <ReadingModal
          key={form.key}
          draft={form.draft}
          today={form.today}
          isOpen={formOpen}
          onOpenChange={setFormOpen}
          onDelete={dialogs.openDelete}
          onSaved={(date) => {
            setFormOpen(false);
            showSaved(date, form.today);
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          key={deleting.id}
          reading={deleting}
          isOpen={deleteOpen}
          onOpenChange={setDeleteOpen}
        />
      )}
    </ReadingDialogsContext>
  );
}
