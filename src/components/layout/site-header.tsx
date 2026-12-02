"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UnreadProvider, useUnread } from "@/components/layout/unread-provider";
import { Button } from "@/components/ui/button";
import { WHO_COOKIE, cookieValue, parseWho } from "@/lib/who";

// The Supabase session cookie. This only chooses what to show; it proves nothing, and
// every protected page still verifies the session on the server.
const SESSION_COOKIE = /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/;

const noSubscription = () => () => {};

/** What the browser's cookies say about the visitor. `null` until the page is in the browser. */
function useCookieState(): { signedIn: boolean; who: string | null } | null {
  // Reading the path re-renders this after a navigation, for example after signing out.
  usePathname();
  const raw = useSyncExternalStore(
    noSubscription,
    () =>
      `${SESSION_COOKIE.test(document.cookie) ? "1" : "0"}${cookieValue(document.cookie, WHO_COOKIE) ?? ""}`,
    () => null,
  );
  return useMemo(
    () => (raw === null ? null : { signedIn: raw.startsWith("1"), who: raw.slice(1) || null }),
    [raw],
  );
}

/** Loads the unread count once, since public pages do not render it on the server. */
function LoadUnread() {
  const { refresh } = useUnread();
  useEffect(() => refresh(), [refresh]);
  return null;
}

/**
 * The header of the public pages. It is chosen in the browser, so these pages can be built
 * once and served from the nearest edge location: visitors who are not signed in see the
 * simple header, and signed-in visitors see the same header as inside the app.
 */
export function SiteHeader() {
  const state = useCookieState();
  const who = useMemo(() => parseWho(state?.who), [state?.who]);

  if (state?.signedIn && who) {
    return (
      <UnreadProvider initial={0}>
        <LoadUnread />
        <AppHeader who={who} publicPage />
      </UnreadProvider>
    );
  }

  return (
    <header className="bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/jobs">Find jobs</Link>
          </Button>
          <ThemeToggle />
          {state === null ? (
            // Keeps the space while unknown, so the header does not jump.
            <span aria-hidden className="inline-block h-7 w-16" />
          ) : state.signedIn ? (
            // Signed in on another device, or before this feature: the sign-in page forwards
            // to the right dashboard, which also remembers who is signed in.
            <Button asChild size="sm">
              <Link href="/login" prefetch={false}>
                Open my account
              </Link>
            </Button>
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
