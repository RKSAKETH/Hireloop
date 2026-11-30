import { after, NextResponse } from "next/server";
import { apiError, requireApiRole } from "@/lib/api";
import { assertManagerOwnsApplication } from "@/lib/authz";
import { AppError } from "@/lib/errors";
import { canReprocess, LIMITS, MAX_PROCESSING_ATTEMPTS } from "@/lib/limits";
import { claimApplication, runProcessing } from "@/lib/processing";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Manager-triggered reprocessing of a failed or stuck application. */
export async function POST(
  request: Request,
  context: RouteContext<"/api/applications/[id]/process">,
) {
  try {
    const { user } = await requireApiRole(request, "MANAGER");
    const { id } = await context.params;
    const application = await assertManagerOwnsApplication(user.id, id);

    if (application.processingAttempts >= MAX_PROCESSING_ATTEMPTS) {
      throw new AppError(
        `This application was already reprocessed ${LIMITS.reprocessAttemptsPerApplication} times.`,
        429,
      );
    }
    if (!canReprocess(application)) {
      throw new AppError("This application cannot be reprocessed right now.", 409);
    }

    const attempt = await claimApplication(id);
    if (attempt === null) throw new AppError("Processing is already running.", 409);
    after(() => runProcessing(id, attempt));

    return NextResponse.json({ started: true }, { status: 202 });
  } catch (error) {
    return apiError("api.reprocess", error);
  }
}
