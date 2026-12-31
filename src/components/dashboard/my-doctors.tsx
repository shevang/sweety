"use client";

import { parseDate } from "@internationalized/date";
import { RiArrowLeftSLine, RiPencilLine } from "@remixicon/react";
import Link from "next/link";
import { useId, useState, useTransition, type FormEvent } from "react";
import { addDoctor, removeDoctor, saveBirthDate } from "@/app/dashboard/doctors/actions";
import { Button } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { hintTextClassName } from "@/components/base/input/hint-text";
import { Input } from "@/components/base/input/input";
import { AlertDialog } from "@/components/base/modal/modal";
import {
  birthDateError,
  EARLIEST_BIRTH,
  formatAge,
  formatPatientNumber,
  type Doctor,
  type Patient,
} from "@/lib/people";
import { formatDate } from "@/lib/readings";
import { useMediaQuery } from "@/lib/use-media-query";

const OFFLINE = "Couldn't reach the server. Please try again.";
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
  const [email, setEmail] = useState("");
  // Undefined until typed in, so the field follows the saved date.
  const [typedBirthDate, setTypedBirthDate] = useState<string>();
  const birthDate = typedBirthDate ?? user.dateOfBirth ?? "";
  const [error, setError] = useState<{ field: "email" | "birthDate"; message: string }>();
  const [pending, startTransition] = useTransition();
  // Outlives `removeOpen` so the text stays put while the dialog animates out.
  const [removing, setRemoving] = useState<Doctor>();
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removeError, setRemoveError] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const birthDateProblem = birthDateError(birthDate, today);
    if (email.trim() && birthDateProblem) {
      setError({ field: "birthDate", message: birthDateProblem });
      return;
    }
    startTransition(async () => {
      const failure = await addDoctor(email, birthDate).catch(() => OFFLINE);
      setError(failure ? { field: "email", message: failure } : undefined);
      if (!failure) {
        setEmail("");
        setTypedBirthDate(undefined);
      }
    });
  }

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
          <h2 className="text-headline-medium text-text-primary">Who can view your reports</h2>
          <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-4">
            <div>
              <Input
                label="Doctor's email address"
                type="email"
                autoComplete="off"
                placeholder="doctor@example.com"
                isInvalid={error?.field === "email"}
                value={email}
                onChange={(value) => {
                  setEmail(value);
                  setError(undefined);
                }}
              />
              {error?.field === "email" && <FieldError>{error.message}</FieldError>}
            </div>
            <BirthDateField
              label="Your date of birth"
              value={birthDate}
              today={today}
              error={error?.field === "birthDate" ? error.message : undefined}
              onChange={(value) => {
                setTypedBirthDate(value);
                setError(undefined);
              }}
            />
            <Button type="submit" className="self-start" disabled={pending}>
              {pending ? "Adding…" : "Add doctor"}
            </Button>
          </form>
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
            const failure = await removeDoctor(removing.id).catch(() => OFFLINE);
            if (failure) {
              setRemoveError(failure);
              throw new Error(failure); // Keeps the dialog open.
            }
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

function FieldError({ children }: { children: string }) {
  return (
    <p role="alert" className={`mt-1 ${hintTextClassName(true)}`}>
      {children}
    </p>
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
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(saved ?? "");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const failure = await saveBirthDate(date).catch(() => OFFLINE);
      setError(failure ?? undefined);
      if (!failure) setEditing(false);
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

/** The calendar from the reports page, starting with a choice of year. */
function BirthDateField({
  label,
  value,
  today,
  error,
  onChange,
}: {
  label: string;
  value: string;
  today: string;
  error?: string;
  onChange: (date: string) => void;
}) {
  const id = useId();
  const isWide = useMediaQuery("(min-width: 768px)");

  return (
    <div role="group" aria-labelledby={id} className="flex flex-col">
      <span id={id} className="text-body-medium text-text-primary">
        {label}
      </span>
      <DatePicker
        chooseYear
        aria-label={label}
        className="mt-1 w-full"
        // Beside the field when there is room, so a whole month fits in a short window.
        placement={isWide ? "right top" : "bottom"}
        offset={isWide ? 28 : 4}
        minValue={parseDate(EARLIEST_BIRTH)}
        maxValue={parseDate(today)}
        outOfRangeMessage="Choose a date from 1900 to today."
        isInvalid={Boolean(error)}
        value={value ? parseDate(value) : null}
        onChange={(date) => date && onChange(date.toString())}
      />
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        <p className="mt-1 text-caption-1-medium text-text-secondary">
          Your doctor sees your age, worked out from this.
        </p>
      )}
    </div>
  );
}
