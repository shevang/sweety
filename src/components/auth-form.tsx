"use client";

import Link from "next/link";
import {
  useActionState,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { signIn, signUp } from "@/lib/save";
import type { Role } from "@shared/people";

type AuthState = { error: string; name: string; email: string; role: Role } | null;

/** Sends the form, then opens `next`. Returns what to show if it is refused. */
async function submit(
  form: FormData,
  send: (fields: { name: string; email: string; password: string; role: Role }) => Promise<string | null>,
  next: string,
): Promise<AuthState> {
  const text = (key: string) => String(form.get(key) ?? "");
  const fields = {
    name: text("name"),
    email: text("email"),
    role: (text("role") === "doctor" ? "doctor" : "patient") as Role,
  };
  const error = await send({ ...fields, password: text("password") });
  if (error) return { error, ...fields };
  window.location.assign(next); // A full load, so nothing of another user stays.
  return new Promise<never>(() => {}); // Keeps the button busy until then.
}

const copy = {
  login: {
    action: (_state: AuthState, form: FormData) => submit(form, signIn, "/dashboard"),
    title: "Sign in",
    pendingLabel: "Signing in…",
    subtitle: "Welcome back. Please enter your details.",
    prompt: "Don't have an account?",
    linkLabel: "Sign up",
    linkHref: "/signup",
  },
  signup: {
    action: (_state: AuthState, form: FormData) => submit(form, signUp, "/login?registered=1"),
    title: "Sign up",
    pendingLabel: "Creating account…",
    subtitle: "Create your account to get started.",
    prompt: "Already have an account?",
    linkLabel: "Sign in",
    linkHref: "/login",
  },
} as const;

const linkStyle =
  "rounded-sm font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Field({
  label,
  id,
  action,
  ...input
}: { label: string; id: string; action?: ReactNode } & ComponentProps<"input">) {
  // The action comes after the input in the DOM so Tab goes from email to password.
  return (
    <div className="relative">
      <label htmlFor={id} className="block text-sm font-medium leading-5">
        {label}
      </label>
      <input
        id={id}
        name={id}
        required
        className="mt-[5px] block h-[39px] w-full rounded-md border border-line bg-background-primary-default px-3 text-base text-ink shadow-xs outline-none placeholder:text-muted focus:border-brand focus:ring-3 focus:ring-brand/20 lg:text-[15px]"
        {...input}
      />
      {action && (
        <div className="absolute right-0 top-0 text-sm leading-5">{action}</div>
      )}
    </div>
  );
}

const ROLES: { id: Role; label: string }[] = [
  { id: "patient", label: "Patient" },
  { id: "doctor", label: "Doctor" },
];

function RoleChoice({
  role,
  submitted = "patient",
  onChange,
}: {
  role: Role;
  /** React resets the form after each attempt, back to this choice. */
  submitted?: Role;
  onChange: (role: Role) => void;
}) {
  return (
    <fieldset>
      <legend className="block text-sm font-medium leading-5">I am a</legend>
      <div className="mt-[5px] grid grid-cols-2 gap-2">
        {ROLES.map(({ id, label }) => (
          <label
            key={id}
            className="relative flex h-[39px] cursor-pointer items-center justify-center rounded-md border border-line text-[15px] text-ink shadow-xs has-checked:border-brand has-checked:bg-brand-soft has-checked:font-medium has-focus-visible:ring-3 has-focus-visible:ring-brand/20"
          >
            <input
              type="radio"
              name="role"
              value={id}
              defaultChecked={submitted === id}
              onChange={() => onChange(id)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
      {role === "doctor" && (
        <p className="mt-1.5 text-sm leading-5 text-muted">
          You&apos;ll see a patient&apos;s reports once they add you by email.
        </p>
      )}
    </fieldset>
  );
}

export function AuthForm({
  mode,
  children,
}: {
  mode: keyof typeof copy;
  children?: ReactNode;
}) {
  const { action, title, pendingLabel, subtitle, prompt, linkLabel, linkHref } =
    copy[mode];
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, null);
  const [notice, setNotice] = useState("");
  const [role, setRole] = useState<Role>("patient");
  const isLogin = mode === "login";

  return (
    <>
      <h1 className="text-[28px] font-semibold leading-9 tracking-[-0.02em]">
        {title}
      </h1>
      <p className="mt-1.5 text-[15px] leading-6 text-muted">{subtitle}</p>
      {children}

      <form action={formAction} className="mt-[26px] space-y-5">
        {!isLogin && (
          <RoleChoice role={role} submitted={state?.role} onChange={setRole} />
        )}
        {!isLogin && (
          <Field
            label="Full name"
            id="name"
            autoComplete="name"
            placeholder="Your name"
            maxLength={100}
            defaultValue={state?.name}
          />
        )}
        <Field
          label="Email address"
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={state?.email}
        />
        <Field
          label="Password"
          id="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          minLength={isLogin ? undefined : 8}
          placeholder={isLogin ? "•••••••••••••" : "At least 8 characters"}
          action={
            isLogin && (
              <button
                type="button"
                className={`${linkStyle} cursor-pointer`}
                onClick={() => setNotice("Password reset isn't available yet.")}
              >
                Forgot password?
              </button>
            )
          }
        />
        {state?.error && (
          <p role="alert" className="text-sm text-text-destructive">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="disabled:cursor-default disabled:opacity-70 h-[39px] w-full cursor-pointer rounded-md bg-brand text-[15px] font-medium text-white shadow-xs transition-colors hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {pending ? pendingLabel : title}
        </button>
      </form>

      <p
        role="status"
        className="mt-3 text-center text-sm text-muted empty:hidden"
      >
        {notice}
      </p>

      <p className="mt-5 text-center text-sm leading-5 text-muted">
        {prompt}{" "}
        <Link href={linkHref} className={linkStyle}>
          {linkLabel}
        </Link>
      </p>
    </>
  );
}
