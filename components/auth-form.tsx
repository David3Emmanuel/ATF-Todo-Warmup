"use client";

import Link from "next/link";
import { useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";

type Errors = { email?: string; password?: string; form?: string };

const COPY = {
  login: {
    title: "Log in",
    submit: "Log in",
    busy: "Logging in…",
    prompt: "New here?",
    link: "Create an account",
    href: "/signup",
  },
  signup: {
    title: "Create your account",
    submit: "Create account",
    busy: "Creating account…",
    prompt: "Already have an account?",
    link: "Log in",
    href: "/login",
  },
};

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const copy = COPY[mode];
  const signup = mode === "signup";
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));

    const fail = (next: Errors) => {
      setErrors(next);
      const field = next.email ? "email" : next.password ? "password" : null;
      if (field) form.querySelector<HTMLElement>(`#${field}`)?.focus();
    };

    if (!email || !password) {
      return fail({
        email: email ? undefined : "Enter your email address.",
        password: password ? undefined : "Enter a password.",
      });
    }

    setErrors({});
    setBusy(true);
    try {
      await api("POST", `/api/auth/${mode}`, { email, password });
      // A full load, so nothing cached from a previous user can be shown.
      window.location.assign("/lists");
    } catch (error) {
      setBusy(false);
      const field = error instanceof ApiError ? error.field : undefined;
      fail({
        [field === "email" || field === "password" ? field : "form"]:
          errorMessage(error),
      });
    }
  }

  return (
    <div className="auth-card">
      <p className="brand">Tick</p>
      <h1>{copy.title}</h1>
      {/* method=post keeps the password out of the URL if JS hasn't loaded. */}
      <form method="post" onSubmit={submit} noValidate>
        {errors.form && (
          <p className="alert" role="alert">
            {errors.form}
          </p>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-note" : undefined}
          />
          {errors.email && (
            <p className="field-error" id="email-note">
              {errors.email}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password || signup ? "password-note" : undefined
            }
          />
          {(errors.password || signup) && (
            <p
              className={errors.password ? "field-error" : "hint"}
              id="password-note"
            >
              {errors.password ?? "At least 8 characters."}
            </p>
          )}
        </div>
        <button className="button" disabled={busy}>
          {busy ? copy.busy : copy.submit}
        </button>
      </form>
      <p className="auth-switch">
        {copy.prompt} <Link href={copy.href}>{copy.link}</Link>
      </p>
    </div>
  );
}
