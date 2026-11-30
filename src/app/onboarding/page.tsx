import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { OnboardingForm } from "@/components/profile/onboarding-form";
import { getProfile, requireUser } from "@/lib/auth";
import { destinationFor } from "@/lib/roles";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const next = safeNextPath((await searchParams).next);
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (profile) redirect(destinationFor(profile.role, next));

  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-2xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <SignOutButton />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">Set up your profile</h1>
        <p className="text-muted-foreground mt-1 mb-8 text-sm">Signed in as {user.email}</p>
        <OnboardingForm suggestedName={user.suggestedName} next={next} />
      </main>
    </>
  );
}
