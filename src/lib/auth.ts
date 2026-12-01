import "server-only";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import type { Role } from "@/generated/prisma/enums";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { homePathFor } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = {
  id: string;
  email: string;
  suggestedName: string;
  avatarUrl: string | null;
};

function metadataString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

const claimsSchema = z.object({
  sub: z.uuid(),
  email: z.string().min(1),
  is_anonymous: z.boolean().optional(),
  user_metadata: z.record(z.string(), z.unknown()).catch({}),
});

/**
 * The signed-in user, or null. `getClaims()` verifies the token's signature against the
 * project's public key, normally without a network call. It cannot tell that a session
 * was revoked until the token expires, so anything that changes data also asks the Auth
 * server (`confirmSession`). `getSession()` verifies nothing and is never used.
 * `cache` de-duplicates the call within one request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = claimsSchema.safeParse(data?.claims);
  if (!claims.success || claims.data.is_anonymous) return null;

  const metadata = claims.data.user_metadata;
  const avatar = metadataString(metadata.avatar_url);
  return {
    id: claims.data.sub,
    email: claims.data.email,
    suggestedName: metadataString(metadata.full_name) ?? metadataString(metadata.name) ?? "",
    avatarUrl: avatar?.startsWith("https://") ? avatar : null,
  };
});

/**
 * Asks the Auth server whether the session is still valid. If it is not, the cookies are
 * cleared. Only call this where cookies can be written: actions and route handlers.
 */
export async function isSessionLive(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (user) return true;
  // An unreachable Auth server must not sign anyone out.
  if (error && isAuthRetryableFetchError(error)) {
    throw new AppError("We could not verify your sign-in. Please try again.", 503);
  }
  await supabase.auth.signOut({ scope: "local" });
  return false;
}

export async function confirmSession(): Promise<void> {
  if (!(await isSessionLive())) redirect("/login");
}

export const getProfile = cache((userId: string) =>
  prisma.profile.findUnique({ where: { id: userId } }),
);

/** User and profile if present. For pages that also render for signed-out visitors. */
export async function getViewer() {
  const user = await getCurrentUser();
  if (!user) return null;
  return { user, profile: await getProfile(user.id) };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireProfile() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile) redirect("/onboarding");
  return { user, profile };
}

/** Signed-in users with the wrong role are sent to their own area. */
export async function requireRole(role: Role) {
  const session = await requireProfile();
  if (session.profile.role !== role) redirect(homePathFor(session.profile.role));
  return session;
}

// Variants for server actions that change data. The Auth server check runs alongside the
// profile lookup, so it adds little waiting time.

export async function requireUserForWrite(): Promise<SessionUser> {
  const [user] = await Promise.all([requireUser(), confirmSession()]);
  return user;
}

export async function requireProfileForWrite() {
  const [session] = await Promise.all([requireProfile(), confirmSession()]);
  return session;
}

export async function requireRoleForWrite(role: Role) {
  const [session] = await Promise.all([requireRole(role), confirmSession()]);
  return session;
}
