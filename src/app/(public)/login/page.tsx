import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell, OrDivider } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getViewer } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { destinationFor } from "@/lib/roles";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const viewer = await getViewer();
  if (viewer) {
    redirect(viewer.profile ? destinationFor(viewer.profile.role, next) : "/onboarding");
  }
  const emailAuth = publicEnv().NEXT_PUBLIC_ENABLE_EMAIL_AUTH === "true";

  return (
    <AuthShell
      title="Welcome to HireLoop"
      description="Sign in to your account."
      tab={emailAuth ? "signin" : undefined}
      next={next}
    >
      {params.error && (
        <Alert variant="destructive">
          <AlertDescription>
            That sign-in did not complete. A link can expire, or fail when it is opened in a
            different browser from the one you asked for it in. Please try again.
          </AlertDescription>
        </Alert>
      )}
      <GoogleButton next={next} />
      {emailAuth && (
        <>
          <OrDivider />
          <SignInForm next={next} />
        </>
      )}
    </AuthShell>
  );
}
