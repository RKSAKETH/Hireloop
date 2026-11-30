import { after, NextResponse } from "next/server";
import { apiError, requireApiRole } from "@/lib/api";
import { createApplication } from "@/lib/applications";
import { AppError } from "@/lib/errors";
import { MAX_RESUME_BYTES } from "@/lib/pdf";
import { processApplication } from "@/lib/processing";
import { assertValidResume } from "@/lib/storage";
import { applicationInputSchema, displayFileName } from "@/lib/validation/application";

export const runtime = "nodejs";
export const maxDuration = 60; // includes the AI processing that runs after the response

// Room for the cover note and multipart boundaries on top of the file.
const MAX_BODY_BYTES = MAX_RESUME_BYTES + 100 * 1024;

export async function POST(request: Request) {
  try {
    const { user } = await requireApiRole(request, "CANDIDATE");

    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      throw new AppError("The resume must be 4 MB or smaller.", 413);
    }
    const form = await request.formData().catch(() => {
      throw new AppError("The upload could not be read.", 400);
    });

    const input = applicationInputSchema.parse({
      jobId: form.get("jobId"),
      coverNote: form.get("coverNote") ?? "",
    });
    const file = form.get("resume");
    if (!(file instanceof File)) throw new AppError("Attach your resume as a PDF.", 400);
    if (file.size > MAX_RESUME_BYTES) {
      throw new AppError("The resume must be 4 MB or smaller.", 413);
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    assertValidResume(file, bytes);

    const applicationId = await createApplication({
      candidateId: user.id,
      ...input,
      fileName: displayFileName(file.name),
      bytes,
    });

    // The candidate gets an immediate response; analysis continues afterwards.
    after(() => processApplication(applicationId));

    return NextResponse.json({ applicationId }, { status: 201 });
  } catch (error) {
    return apiError("api.apply", error);
  }
}
