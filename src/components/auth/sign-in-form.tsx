"use client";

import Link from "next/link";
import { useState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { ResendButton } from "@/components/auth/resend-button";
import { Field } from "@/components/shared/field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { friendlyAuthError } from "@/lib/auth-errors";
import { callbackPath } from "@/lib/auth-links";
import { notify } from "@/lib/notify";
import { createClient } from "@/lib/supabase/client";

export function SignInForm({ next }: { next: string | null }) {
  const [pending, setPending] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    setPending(true);
    setUnconfirmed(null);

    const { error } = await createClient().auth.signInWithPassword({
      email,
      password: String(form.get("password")),
    });
    if (error) {
      if (error.code === "email_not_confirmed") setUnconfirmed(email);
      else notify.error(friendlyAuthError(error));
      setPending(false);
      return;
    }
    // Full navigation so the server sees the new session cookie.
    window.location.assign(callbackPath(next));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {unconfirmed && (
        <Alert>
          <AlertDescription className="space-y-2">
            <p>
              <strong>{unconfirmed}</strong> is not confirmed yet. Open the link in the email we
              sent, or get a new one.
            </p>
            <ResendButton email={unconfirmed} next={next} />
          </AlertDescription>
        </Alert>
      )}
      <Field id="email" label="Email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field id="password" label="Password">
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm underline underline-offset-4">
          Forgot password?
        </Link>
      </div>
      <SubmitButton pending={pending} className="w-full" size="lg">
        Sign in
      </SubmitButton>
    </form>
  );
}
