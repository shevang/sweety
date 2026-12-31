import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthForm mode="login">
      <Suspense>
        <RegisteredNotice searchParams={searchParams} />
      </Suspense>
    </AuthForm>
  );
}

async function RegisteredNotice({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  if (!(await searchParams).registered) return null;
  return (
    <p
      role="status"
      className="mt-5 rounded-md bg-notification-success-background px-3 py-2.5 text-sm text-text-primary"
    >
      Your account is ready. Sign in to continue.
    </p>
  );
}
