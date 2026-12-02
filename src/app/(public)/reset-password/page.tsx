import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  // The emailed link signs the person in, so only a signed-in visitor can change the password.
  const viewer = await getViewer();

  if (!viewer) {
    return (
      <AuthShell
        title="This link has expired"
        description="Reset links work once, and only in the browser you asked for them in."
      >
        <Button asChild className="w-full" size="lg">
          <Link href="/forgot-password">Get a new link</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" description="You will stay signed in afterwards.">
      <ResetPasswordForm />
    </AuthShell>
  );
}
