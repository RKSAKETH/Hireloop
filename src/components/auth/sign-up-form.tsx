"use client";

import { MailCheck } from "lucide-react";
import { useState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { ResendButton } from "@/components/auth/resend-button";
import { Field } from "@/components/shared/field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { friendlyAuthError, isExistingAccount } from "@/lib/auth-errors";
import { callbackPath } from "@/lib/auth-links";
import { notify } from "@/lib/notify";
import { createClient } from "@/lib/supabase/client";

const MIN_PASSWORD = 8;

export function SignUpForm({ next }: { next: string | null }) {
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    if (password.length < MIN_PASSWORD) {
      setProblem(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setProblem(null);
    setPending(true);

    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}${callbackPath(next)}` },
    });
    if (error) {
      notify.error(friendlyAuthError(error));
      setPending(false);
    } else if (isExistingAccount(data.user)) {
      notify.error(friendlyAuthError({ code: "user_already_exists" }));
      setPending(false);
    } else if (data.session) {
      // Email confirmation is off: the account is ready now.
      window.location.assign(callbackPath(next));
    } else {
      setSentTo(email);
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4 text-center" role="status">
        <MailCheck className="text-primary mx-auto size-10" aria-hidden />
        <div className="space-y-1">
          <h2 className="font-serif text-xl">Check your inbox</h2>
          <p className="text-muted-foreground text-sm">
            We sent a link to <strong className="text-foreground">{sentTo}</strong>. Open it in this
            browser to finish creating your account.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <ResendButton email={sentTo} next={next} />
          <Button variant="ghost" size="sm" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id="email" label="Email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field
        id="password"
        label="Password"
        hint={`At least ${MIN_PASSWORD} characters`}
        errors={problem ? [problem] : undefined}
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          aria-describedby="password-error"
          required
        />
      </Field>
      <SubmitButton pending={pending} className="w-full" size="lg">
        Create account
      </SubmitButton>
    </form>
  );
}
