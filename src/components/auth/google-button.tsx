"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { callbackPath } from "@/lib/auth-links";
import { notify } from "@/lib/notify";
import { createClient } from "@/lib/supabase/client";

export function GoogleButton({ next }: { next: string | null }) {
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${callbackPath(next)}` },
    });
    // On success the browser leaves for Google, so only failures continue here.
    if (error) {
      notify.error("Google sign-in could not start. Please try again.");
      setPending(false);
    }
  }

  return (
    <Button className="w-full" size="lg" onClick={signIn} disabled={pending} aria-busy={pending}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      Continue with Google
    </Button>
  );
}
