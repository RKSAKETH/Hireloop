"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { friendlyAuthError } from "@/lib/auth-errors";
import { callbackPath } from "@/lib/auth-links";
import { notify } from "@/lib/notify";
import { createClient } from "@/lib/supabase/client";

const COOLDOWN_SECONDS = 60;

/** Sends the confirmation email again, no more than once a minute. */
export function ResendButton({ email, next }: { email: string; next: string | null }) {
  const [wait, setWait] = useState(0);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setSending(true);
    const { error } = await createClient().auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}${callbackPath(next)}` },
    });
    setSending(false);
    if (error) {
      notify.error(friendlyAuthError(error));
      return;
    }
    notify.success("Confirmation email sent");
    setWait(COOLDOWN_SECONDS);
  }

  return (
    <Button variant="outline" size="sm" onClick={resend} disabled={sending || wait > 0}>
      {wait > 0 ? `Send again in ${wait}s` : "Send the email again"}
    </Button>
  );
}
