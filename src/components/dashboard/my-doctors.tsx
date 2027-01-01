"use client";

import { RiAddLine, RiArrowLeftSLine, RiPencilLine } from "@remixicon/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/base/buttons/button";
import { hintTextClassName } from "@/components/base/input/hint-text";
import { AlertDialog } from "@/components/base/modal/modal";
import {
  formatAge,
  formatPatientNumber,
  type Doctor,
  type Patient,
} from "@shared/people";
import { removeDoctor, saveBirthDate } from "@/lib/save";
import { formatDate } from "@shared/readings";
import { AddDoctorModal } from "./add-doctor-modal";
import { BirthDateField } from "./birth-date-field";

const card = "min-w-0 rounded-3xl border border-border-button-default p-4 sm:p-6";

/** Where a patient chooses who can view their reports. */
export function MyDoctors({
  user,
  today,
  doctors,
}: {
  user: Patient;
  today: string;
  doctors: Doctor[];
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [addKey, setAddKey] = useState(0);
  // Outlives `removeOpen` so the text stays put while the dialog animates out.
  const [removing, setRemoving] = useState<Doctor>();
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removeError, setRemoveError] = useState<string>();

  return (
    <>
      <Link
        href="/dashboard"
        className="-ms-1 inline-flex items-center rounded-md text-body-medium text-brand-link outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <RiArrowLeftSLine className="size-5" aria-hidden />
        Back to today
      </Link>
      <h1 className="mt-4 text-title-2-semibold text-text-primary">My doctors</h1>
      <p className="mt-1 text-body-regular text-text-secondary">
        Doctors you add can view your reports. They can&apos;t change your readings, and you
        can remove them at any time.
      </p>

      <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-headline-medium text-text-primary">Who can view your reports</h2>
            <Button
              leadingIcon={RiAddLine}
              onClick={() => {
                setAddKey((key) => key + 1); // Start with an empty form.
                setAddOpen(true);
              }}
            >
              Add doctor
            </Button>
          </div>
          {doctors.length ? (
            <ul className="mt-4 divide-y divide-separator-border border-t border-separator-border">
              {doctors.map((doctor) => (
                <li key={doctor.id} className="flex items-center gap-3 py-3 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-body-medium break-words text-text-primary">{doctor.name}</p>
                    <p className="text-body-regular break-words text-text-secondary">
                      <bdi>{doctor.email}</bdi>
                    </p>
                  </div>
                  <Button
                    size="small"
                    variant="secondary"
                    aria-label={`Remove ${doctor.name}`}
                    onClick={() => {
                      setRemoveError(undefined);
                      setRemoving(doctor);
                      setRemoveOpen(true);
                    }}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-body-regular text-text-secondary">
              You haven&apos;t added a doctor, so only you can see your reports.
            </p>
          )}
        </section>

        <section className={card}>
          <h2 className="text-headline-medium text-text-primary">How your doctor finds you</h2>
          <dl className="mt-4 flex flex-col gap-3">
            <Detail label="Patient ID">{formatPatientNumber(user.patientNumber)}</Detail>
            <Detail label="Name">{user.name}</Detail>
            <Detail label="Email address">
              <bdi>{user.email}</bdi>
            </Detail>
          </dl>
          {(user.dateOfBirth || doctors.length > 0) && (
            <BirthDate saved={user.dateOfBirth} today={today} />
          )}
        </section>
      </div>

      <AddDoctorModal
        key={addKey}
        savedBirthDate={user.dateOfBirth}
        today={today}
        isOpen={addOpen}
        onOpenChange={setAddOpen}
      />
      {removing && (
        <AlertDialog
          isOpen={removeOpen}
          onOpenChange={setRemoveOpen}
          title="Remove this doctor?"
          description={`${removing.name} (${removing.email}) will no longer be able to view your reports.`}
          confirmLabel="Remove"
          pendingLabel="Removing…"
          onConfirm={async () => {
            setRemoveError(undefined);
            const failure = await removeDoctor(removing.id);
            if (failure) {
              setRemoveError(failure);
              throw new Error(failure); // Keeps the dialog open.
            }
            router.refresh();
          }}
        >
          {removeError && (
            <p role="alert" className={hintTextClassName(true)}>
              {removeError}
            </p>
          )}
        </AlertDialog>
      )}
    </>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-body-regular text-text-secondary">{label}</dt>
      <dd className="text-body-medium break-words text-text-primary">{children}</dd>
    </div>
  );
}

/** Changes the date without adding a doctor. */
function BirthDate({ saved, today }: { saved: string | null; today: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(saved ?? "");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const failure = await saveBirthDate(date);
      setError(failure ?? undefined);
      if (failure) return;
      router.refresh();
      setEditing(false);
    });
  }

  if (saved && !editing) {
    return (
      <div className="mt-3 flex items-end justify-between gap-3">
        <dl>
          <Detail label="Date of birth">
            {formatDate(saved, { day: "numeric", month: "long", year: "numeric" })} (
            {formatAge(saved, today)})
          </Detail>
        </dl>
        <Button
          iconOnly
          size="small"
          variant="secondary"
          className="border-transparent bg-transparent text-text-secondary shadow-none hover:text-brand"
          leadingIcon={RiPencilLine}
          aria-label="Change date of birth"
          onClick={() => {
            setDate(saved);
            setError(undefined);
            setEditing(true);
          }}
        />
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mt-3 flex flex-col gap-3">
      <BirthDateField
        label="Date of birth"
        value={date}
        today={today}
        error={error}
        onChange={(value) => {
          setDate(value);
          setError(undefined);
        }}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {saved && (
          <Button variant="secondary" disabled={pending} onClick={() => setEditing(false)}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
