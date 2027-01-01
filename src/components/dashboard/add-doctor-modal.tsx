"use client";

import { useState, useTransition, type FormEvent } from "react";
import { addDoctor } from "@/app/dashboard/doctors/actions";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";
import { birthDateError } from "@/lib/people";
import { BirthDateField, FieldError } from "./birth-date-field";

export function AddDoctorModal({
  savedBirthDate,
  today,
  isOpen,
  onOpenChange,
}: {
  savedBirthDate: string | null;
  today: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [email, setEmail] = useState("");
  const [birthDate, setBirthDate] = useState(savedBirthDate ?? "");
  const [error, setError] = useState<{ field: "email" | "birthDate"; message: string }>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const birthDateProblem = birthDateError(birthDate, today);
    if (email.trim() && birthDateProblem) {
      setError({ field: "birthDate", message: birthDateProblem });
      return;
    }
    startTransition(async () => {
      const failure = await addDoctor(email, birthDate).catch(
        () => "Couldn't reach the server. Please try again.",
      );
      if (failure) setError({ field: "email", message: failure });
      else onOpenChange(false);
    });
  }

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="sm">
      <ModalHeader title="Add doctor" />
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-col gap-2">
        <ModalBody className="flex flex-col gap-4">
          <div>
            <Input
              label="Doctor's email address"
              type="email"
              autoComplete="off"
              autoFocus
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
            inModal
            label="Your date of birth"
            value={birthDate}
            today={today}
            error={error?.field === "birthDate" ? error.message : undefined}
            onChange={(value) => {
              setBirthDate(value);
              setError(undefined);
            }}
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="secondary" disabled={pending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add doctor"}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
