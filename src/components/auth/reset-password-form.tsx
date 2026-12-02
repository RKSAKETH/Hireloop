"use client";

import { useState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { Field } from "@/components/shared/field";
import { SubmitButton } from "@/components/shared/submit-button";
import { friendlyAuthError } from "@/lib/auth-errors";
import { callbackPath } from "@/lib/auth-links";
import { notify } from "@/lib/notify";
import { createClient } from "@/lib/supabase/client";

const MIN_PASSWORD = 8;

export function ResetPasswordForm() {
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password.length < MIN_PASSWORD) {
      setProblem(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== String(form.get("confirm"))) {
      setProblem("The two passwords are not the same.");
      return;
    }
    setProblem(null);
    setPending(true);

    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      notify.error(friendlyAuthError(error));
      setPending(false);
      return;
    }
    notify.success("Password updated");
    // The callback sends a signed-in person to their own area.
    window.location.assign(callbackPath(null));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field
        id="password"
        label="New password"
        hint={`At least ${MIN_PASSWORD} characters`}
        errors={problem ? [problem] : undefined}
      >
        <PasswordInput id="password" name="password" autoComplete="new-password" required />
      </Field>
      <Field id="confirm" label="Repeat the new password">
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
      </Field>
      <SubmitButton pending={pending} className="w-full" size="lg">
        Save new password
      </SubmitButton>
    </form>
  );
}
