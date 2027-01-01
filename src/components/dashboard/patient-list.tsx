"use client";

import { RiSearchLine } from "@remixicon/react";
import Link from "next/link";
import { useState } from "react";
import { Input } from "@/components/base/input/input";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { formatAge, formatPatientNumber, type Patient } from "@shared/people";

/** A doctor's home screen. */
export function PatientList({
  name,
  today,
  patients,
}: {
  name: string;
  today: string;
  patients: Patient[];
}) {
  const [search, setSearch] = useState("");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = patients.filter((patient) => {
    const text =
      `${patient.name} ${patient.email} ${formatPatientNumber(patient.patientNumber)}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <>
      <section className="rounded-3xl bg-brand-panel p-5 text-text-white sm:p-6">
        <h1 className="text-title-1-semibold break-words">Hello, {name}</h1>
        <p className="mt-1 text-headline-medium">
          {patients.length === 1 ? "1 patient" : `${patients.length} patients`}
        </p>
      </section>

      {patients.length ? (
        <div className="mt-6 overflow-hidden rounded-3xl border border-border-button-default">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
            <h2 className="text-headline-medium text-text-primary">My patients</h2>
            <Input
              type="search"
              aria-label="Search patients"
              placeholder="Name, email or patient ID"
              className="sm:w-72"
              leadingIcon={RiSearchLine}
              value={search}
              onChange={setSearch}
            />
          </div>
          {shown.length ? (
            <Table
              aria-label="My patients"
              className="[&_th]:text-text-secondary! sm:[&_td:first-child]:ps-6! sm:[&_th:first-child]:ps-6!"
            >
              <TableHeader>
                <TableColumn isRowHeader>Name</TableColumn>
                <TableColumn>Patient ID</TableColumn>
                <TableColumn>Age</TableColumn>
                <TableColumn>Email</TableColumn>
              </TableHeader>
              <TableBody>
                {shown.map((patient) => (
                  <TableRow key={patient.id} id={patient.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/patients/${patient.id}`}
                        className="rounded-md text-body-medium text-brand-link outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        {patient.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className="whitespace-nowrap tabular-nums">
                        {formatPatientNumber(patient.patientNumber)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="whitespace-nowrap">
                        {formatAge(patient.dateOfBirth, today)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <bdi>{patient.email}</bdi>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="border-t border-separator-border px-6 py-10 text-center text-body-regular text-text-secondary">
              No patient matches your search.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-6 rounded-3xl border border-border-button-default px-6 py-14 text-center">
          <h2 className="text-headline-medium text-text-primary">No patients yet</h2>
          <p className="mt-1 text-body-regular text-text-secondary">
            Ask your patients to add you under My doctors, using the email you signed up with.
          </p>
        </div>
      )}
    </>
  );
}
