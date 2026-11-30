import type { Role } from "@/generated/prisma/enums";

export function homePathFor(role: Role): string {
  return role === "MANAGER" ? "/manager" : "/candidate/applications";
}

/** Where to go after sign-in: the requested page if this role may open it. */
export function destinationFor(role: Role, next: string | null): string {
  if (!next) return homePathFor(role);
  const otherArea = role === "MANAGER" ? "/candidate" : "/manager";
  const pathname = next.split(/[?#]/)[0] ?? next;
  const inOtherArea = pathname === otherArea || pathname.startsWith(`${otherArea}/`);
  const isEntryPage = pathname === "/login" || pathname === "/onboarding";
  return inOtherArea || isEntryPage ? homePathFor(role) : next;
}
