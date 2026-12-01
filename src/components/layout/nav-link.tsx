"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useUnread } from "@/components/layout/unread-provider";
import { cn } from "@/lib/utils";

/** A dot that pulses from the click until the next page appears. Takes no layout space. */
function PendingDot() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        "absolute top-1 right-1 size-1.5 rounded-full bg-current opacity-0 transition-opacity",
        pending && "animate-pulse opacity-100",
      )}
    />
  );
}

function UnreadCount() {
  const { unread } = useUnread();
  if (unread === 0) return null;
  return (
    <span className="bg-primary text-primary-foreground absolute top-1 left-1/2 ml-1 rounded-full px-1.5 text-xs leading-5 md:static md:ml-0">
      {unread > 99 ? "99+" : unread}
      <span className="sr-only"> unread</span>
    </span>
  );
}

export function NavLink({
  href,
  exact = false,
  showUnread = false,
  children,
}: {
  href: string;
  exact?: boolean;
  showUnread?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[0.7rem] font-medium whitespace-nowrap transition-colors md:min-h-0 md:flex-row md:gap-1.5 md:rounded-lg md:px-3 md:py-1.5 md:text-sm [&_svg]:size-5",
        active
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
      {showUnread && <UnreadCount />}
      <PendingDot />
    </Link>
  );
}
