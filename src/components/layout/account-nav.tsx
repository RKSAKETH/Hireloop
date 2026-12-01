"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { Button } from "@/components/ui/button";

// The Supabase session cookie. This only chooses which button to show; it proves
// nothing, and every protected page still verifies the session on the server.
const SESSION_COOKIE = /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/;

const noSubscription = () => () => {};

/**
 * The signed-in corner of the public header. It is worked out in the browser, so public
 * pages can be built once and served from the nearest edge location.
 */
export function AccountNav() {
  // Reading the path re-renders this after a navigation, for example after signing out.
  usePathname();
  const signedIn = useSyncExternalStore(
    noSubscription,
    () => SESSION_COOKIE.test(document.cookie),
    () => null,
  );

  // Keeps the space while unknown, so the header does not jump.
  if (signedIn === null) return <span aria-hidden className="inline-block h-7 w-16" />;

  if (!signedIn) {
    return (
      <Button asChild size="sm">
        <Link href="/login">Sign in</Link>
      </Button>
    );
  }
  return (
    <>
      {/* The sign-in page forwards signed-in visitors to the right dashboard. */}
      <Button asChild size="sm">
        <Link href="/login" prefetch={false}>
          Dashboard
        </Link>
      </Button>
      <SignOutButton />
    </>
  );
}
