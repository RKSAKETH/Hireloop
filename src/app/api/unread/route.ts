import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { getViewer } from "@/lib/auth";
import { unreadTotal } from "@/lib/conversations";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The signed-in user's unread message count. A route handler rather than a server action,
 * because actions run one at a time and would delay what the user is doing.
 */
export async function GET() {
  try {
    const viewer = await getViewer();
    if (!viewer?.profile) throw new AppError("Sign in to continue.", 401);
    return NextResponse.json(
      { unread: await unreadTotal(viewer.user.id) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError("api.unread", error);
  }
}
