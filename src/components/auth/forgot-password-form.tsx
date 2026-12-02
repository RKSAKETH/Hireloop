"use client";

import { MailCheck } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { friendlyAuthError } from "@/lib/auth-errors";
import { callbackPath } from "@/lib/auth-links";
import { notify } from "@/lib/notify";
import { createClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${callbackPath("/reset-password")}`,
    });
    setPending(false);
    // Rate limits are worth telling; anything else looks the same whether or not the
    // address has an account, so this form cannot be used to find out who has one.
    if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
      notify.error(friendlyAuthError(error));
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="space-y-3 text-center" role="status">
        <MailCheck className="text-primary mx-auto size-10" aria-hidden />
        <h2 className="font-serif text-xl">Check your inbox</h2>
        <p className="text-muted-foreground text-sm">
          If <strong className="text-foreground">{sentTo}</strong> has an account, a link to choose
          a new password is on its way. Open it in this browser.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id="email" label="Email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <SubmitButton pending={pending} className="w-full" size="lg">
        Send reset link
      </SubmitButton>
    </form>
  );
}
