import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/generated/prisma/enums";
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

/**
 * The signed-in user, or null. `getUser()` asks the Supabase Auth server to verify the
 * token; `getSession()` only reads the cookie, so it must never be used to authorize.
 * `cache` de-duplicates the call within one request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;

  const metadata = user.user_metadata;
  const avatar = metadataString(metadata.avatar_url);
  return {
    id: user.id,
    email: user.email,
    suggestedName: metadataString(metadata.full_name) ?? metadataString(metadata.name) ?? "",
    avatarUrl: avatar?.startsWith("https://") ? avatar : null,
  };
});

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
