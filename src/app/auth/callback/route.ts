import { NextResponse, type NextRequest } from "next/server";
import { logError } from "@/lib/log";
import { prisma } from "@/lib/prisma";
import { destinationFor } from "@/lib/roles";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Landing point after Google OAuth and email links (exchanges the code for a session),
 * and after password sign-in (no code; the session cookie already exists).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, origin));

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      logError("auth.callback", error);
      return redirectTo("/login?error=auth");
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return redirectTo("/login?error=auth");

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { role: true },
  });

  if (!profile) {
    return redirectTo(next ? `/onboarding?next=${encodeURIComponent(next)}` : "/onboarding");
  }
  return redirectTo(destinationFor(profile.role, next));
}
