"use client";

import { ChevronDown, LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SignOutDialog } from "@/components/layout/sign-out-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS, type Who } from "@/lib/who";

/** Who is signed in and as what, with a way out. */
export function AccountMenu({ who }: { who: Who }) {
  const [confirming, setConfirming] = useState(false);
  const role = ROLE_LABELS[who.role];
  const settings =
    who.role === "MANAGER"
      ? { href: "/manager/settings", label: "Settings", icon: Settings }
      : { href: "/candidate/profile", label: "Profile", icon: UserRound };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className="hover:bg-muted focus-visible:ring-ring/50 flex items-center gap-2 rounded-lg p-1 pr-2 outline-hidden focus-visible:ring-3"
          aria-label={`Account menu, signed in as ${who.name}, ${role}`}
        >
          <Avatar className="size-8">
            {who.avatarUrl && <AvatarImage src={who.avatarUrl} alt="" />}
            <AvatarFallback>{who.name.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="hidden min-w-0 text-left leading-tight md:block">
            <span className="block max-w-40 truncate text-sm font-medium">{who.name}</span>
            <span className="text-muted-foreground block text-xs">{role}</span>
          </span>
          <ChevronDown className="text-muted-foreground size-4" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="space-y-0.5 py-2">
            <span className="text-foreground block truncate text-sm font-medium">{who.name}</span>
            <span className="block">
              Signed in as {role.toLowerCase()}
              {who.company ? ` at ${who.company}` : ""}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={settings.href}>
              <settings.icon /> {settings.label}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setConfirming(true)}>
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SignOutDialog open={confirming} onOpenChange={setConfirming} />
    </>
  );
}
