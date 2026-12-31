import Link from "next/link";

export default function PatientNotFound() {
  return (
    <div className="rounded-3xl border border-border-button-default px-6 py-14 text-center">
      <h1 className="text-headline-medium text-text-primary">Patient not found</h1>
      <p className="mt-1 text-body-regular text-text-secondary">
        This patient isn&apos;t assigned to you. They may have removed you as their doctor.
      </p>
      <Link
        href="/dashboard"
        className="mt-4 inline-flex rounded-md text-body-medium text-accent-700 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        Back to my patients
      </Link>
    </div>
  );
}
