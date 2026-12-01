import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";
import { getViewer, isSessionLive } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { logError } from "@/lib/log";
import type { Role } from "@/generated/prisma/enums";
import { isSameOrigin } from "@/lib/origin";

/**
 * Authorization for route handlers. Server Actions get an origin check from Next.js;
 * route handlers do not, so it is done here to stop cross-site form posts that would
 * ride on the user's cookies.
 */
export async function requireApiRole(request: Request, role: Role) {
  if (!isSameOrigin(request)) throw new AppError("Cross-origin request refused.", 403);
  const viewer = await getViewer();
  if (!viewer?.profile) throw new AppError("Sign in to continue.", 401);
  // These routes change data, so the Auth server confirms the session too.
  if (!(await isSessionLive())) throw new AppError("Sign in to continue.", 401);
  if (viewer.profile.role !== role) throw new AppError("This is not available to you.", 403);
  return { user: viewer.user, profile: viewer.profile };
}

/** Turns any error into a safe JSON response. */
export function apiError(scope: string, error: unknown): NextResponse {
  if (error instanceof z.ZodError) {
    const message = error.issues[0]?.message ?? "Invalid request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  logError(scope, error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
