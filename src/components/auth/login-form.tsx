"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { notify } from "@/lib/notify";
import { Field } from "@/components/shared/field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ next, emailAuth }: { next: string | null; emailAuth: boolean }) {
  const [pending, setPending] = useState<"google" | "email" | null>(null);
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");

  const callbackPath = next ? `/auth/callback?next=${encodeURIComponent(next)}` : "/auth/callback";

  async function signInWithGoogle() {
    setPending("google");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${callbackPath}` },
    });
    // On success the browser leaves for Google, so only failures continue here.
    if (error) {
      notify.error("Google sign-in could not start. Please try again.");
      setPending(null);
    }
  }

  async function submitEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setPending("email");

    const supabase = createClient();
    const result =
      mode === "signIn"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${window.location.origin}${callbackPath}` },
          });

    if (result.error) {
      notify.error(result.error.message);
      setPending(null);
    } else if (result.data.session) {
      // Full navigation so the server sees the new session cookie.
      window.location.assign(callbackPath);
    } else {
      notify.success("Check your inbox to confirm your email address.");
      setPending(null);
    }
  }

  return (
    <div className="space-y-5">
      <Button
        className="w-full"
        size="lg"
        onClick={signInWithGoogle}
        disabled={pending !== null}
        aria-busy={pending === "google"}
      >
        {pending === "google" && <Loader2 className="animate-spin" aria-hidden />}
        Continue with Google
      </Button>

      {emailAuth && (
        <>
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-muted-foreground text-xs">or use email</span>
            <Separator className="flex-1" />
          </div>
          <form onSubmit={submitEmail} className="space-y-4">
            <Field id="email" label="Email">
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </Field>
            <Field
              id="password"
              label="Password"
              hint={mode === "signUp" ? "At least 8 characters" : undefined}
            >
              <Input
                id="password"
                name="password"
                type="password"
                minLength={mode === "signUp" ? 8 : undefined}
                autoComplete={mode === "signUp" ? "new-password" : "current-password"}
                required
              />
            </Field>
            <SubmitButton
              pending={pending === "email"}
              disabled={pending !== null}
              variant="outline"
              className="w-full"
            >
              {mode === "signIn" ? "Sign in" : "Create account"}
            </SubmitButton>
          </form>
          <Button
            variant="link"
            className="w-full"
            onClick={() => setMode(mode === "signIn" ? "signUp" : "signIn")}
          >
            {mode === "signIn" ? "New here? Create an account" : "Have an account? Sign in"}
          </Button>
        </>
      )}
    </div>
  );
}
