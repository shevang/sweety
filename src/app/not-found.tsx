import Link from "next/link";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <ThemeToggle collapsed className="absolute end-4 top-4" />
      <h1 className="text-title-2-semibold text-text-primary">Page not found</h1>
      <p className="mt-1 text-body-regular text-text-secondary">
        Check the address, or go back to Sweety.
      </p>
      <Link
        href="/dashboard"
        className="mt-4 rounded-md text-body-medium text-brand-link outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        Go to Sweety
      </Link>
    </main>
  );
}
