"use client";

import { useEffect } from "react";
import { AccountMenu } from "@/components/layout/account-menu";
import { Logo } from "@/components/layout/logo";
import { homeFor, navItemsFor } from "@/components/layout/nav-config";
import { NavLink } from "@/components/layout/nav-link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ROLE_LABELS, WHO_COOKIE, encodeWho, type Who } from "@/lib/who";
import { cn } from "@/lib/utils";

const MONTH = 60 * 60 * 24 * 30;

/**
 * Remembers who is signed in for pages that are not rendered per user. Written on every
 * visit to the signed-in area, so it follows an account switch and refreshes itself.
 */
export function WhoSync({ who }: { who: Who }) {
  const value = encodeWho(who);
  useEffect(() => {
    document.cookie = `${WHO_COOKIE}=${value}; path=/; max-age=${MONTH}; samesite=lax`;
  }, [value]);
  return null;
}

/**
 * The header of the signed-in experience. Candidates and recruiters get different tabs and
 * a different colored strip, so it is always clear which account is in use. The public job
 * pages show this same header to signed-in visitors.
 */
export function AppHeader({
  who,
  publicPage = false,
}: {
  who: Who;
  /** Public pages need room under the phone tab bar, which a data attribute asks for. */
  publicPage?: boolean;
}) {
  const manager = who.role === "MANAGER";
  const items = navItemsFor(who.role);

  return (
    <header
      data-public-nav={publicPage ? "" : undefined}
      className="bg-background md:bg-background/90 sticky top-0 z-40 border-b md:backdrop-blur"
    >
      <div
        className={cn(
          "text-xs font-medium tracking-wide",
          manager ? "bg-foreground text-background" : "bg-primary text-primary-foreground",
        )}
      >
        <div className="mx-auto flex h-6 w-full max-w-6xl items-center gap-2 px-4 [body:has([data-wide])_&]:max-w-[100rem]">
          <span className="font-mono uppercase">
            {manager ? "Recruiter workspace" : "Candidate account"}
          </span>
          {manager && who.company && <span className="truncate opacity-75">· {who.company}</span>}
        </div>
      </div>
      {/* Lines up with the page below when that page uses the full width. */}
      <div className="mx-auto w-full max-w-6xl px-4 [body:has([data-wide])_&]:max-w-[100rem]">
        <div className="flex h-14 items-center justify-between gap-2">
          <Logo href={homeFor(who.role)} />
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <AccountMenu who={who} />
          </div>
        </div>
        {/* A bottom bar on phones, within thumb reach; a row of tabs otherwise. */}
        <nav
          aria-label={`${ROLE_LABELS[who.role]} navigation`}
          className="bg-card fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col border-t pb-[env(safe-area-inset-bottom)] md:static md:-mx-1 md:flex md:gap-1 md:border-t-0 md:bg-transparent md:px-1 md:pb-2"
        >
          {items.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              exact={item.exact}
              showUnread={item.showUnread}
            >
              <span className="md:hidden" aria-hidden>
                {item.icon}
              </span>
              <span className="md:hidden">{item.shortLabel}</span>
              <span className="hidden md:inline">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
