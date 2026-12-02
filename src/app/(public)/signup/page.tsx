import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell, OrDivider } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { getViewer } from "@/lib/auth";
import { withNext } from "@/lib/auth-links";
import { publicEnv } from "@/lib/env";
import { destinationFor } from "@/lib/roles";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const next = safeNextPath((await searchParams).next);
  if (publicEnv().NEXT_PUBLIC_ENABLE_EMAIL_AUTH !== "true") redirect(withNext("/login", next));

  const viewer = await getViewer();
  if (viewer) {
    redirect(viewer.profile ? destinationFor(viewer.profile.role, next) : "/onboarding");
  }

  return (
    <AuthShell
      title="Create your HireLoop account"
      description="You choose candidate or recruiter in the next step."
      tab="signup"
      next={next}
    >
      <GoogleButton next={next} />
      <OrDivider />
      <SignUpForm next={next} />
    </AuthShell>
  );
}
