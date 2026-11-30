import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import { homePathFor } from "@/lib/roles";

export async function SiteHeader() {
  const viewer = await getViewer();

  return (
    <header className="bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/jobs">Find jobs</Link>
          </Button>
          <ThemeToggle />
          {viewer ? (
            <>
              <Button asChild size="sm">
                <Link href={viewer.profile ? homePathFor(viewer.profile.role) : "/onboarding"}>
                  {viewer.profile ? "Dashboard" : "Finish setup"}
                </Link>
              </Button>
              <SignOutButton />
            </>
          ) : (
            <Button asChild size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
