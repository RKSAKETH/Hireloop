"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { activeModelName } from "@/lib/ai/generate";
import { generateInterviewQuestions } from "@/lib/ai/questions";
import { errorStatus } from "@/lib/ai/retry";
import { parsedProfileSchema, type InterviewQuestion } from "@/lib/ai/schemas";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { changeApplicationStatus } from "@/lib/application-status";
import { requireRoleForWrite } from "@/lib/auth";
import { assertManagerOwnsApplication } from "@/lib/authz";
import { isMasked } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { AppError } from "@/lib/errors";
import { logError } from "@/lib/log";
import { notifyStatusChange } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { assertQuestionRate, lockKey } from "@/lib/rate-limit";
import { MANAGER_STATUSES } from "@/lib/status";
import { createResumeSignedUrl } from "@/lib/storage";
import { managerNotesSchema } from "@/lib/validation/application";

const managerStatusSchema = z.enum(MANAGER_STATUSES);

export async function setApplicationStatus(
  applicationId: string,
  status: unknown,
): Promise<ActionResult> {
  return runAction("review.status", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    await assertManagerOwnsApplication(user.id, applicationId);
    const to = managerStatusSchema.parse(status);

    await changeApplicationStatus({ applicationId, actorId: user.id, actor: "MANAGER", to });
    after(() => notifyStatusChange(applicationId));

    revalidatePath("/manager", "layout");
    revalidatePath("/candidate", "layout");
    return { ok: true, data: undefined, message: "Status updated" };
  });
}

export async function saveManagerNotes(
  applicationId: string,
  notes: unknown,
): Promise<ActionResult> {
  return runAction("review.notes", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    await assertManagerOwnsApplication(user.id, applicationId);
    await prisma.application.update({
      where: { id: applicationId },
      data: { managerNotes: managerNotesSchema.parse(notes) },
    });
    revalidatePath(`/manager/applications/${applicationId}`);
    return { ok: true, data: undefined, message: "Notes saved" };
  });
}

/** A 60 second link, created only after the ownership check. */
export async function getResumeUrl(applicationId: string): Promise<ActionResult<{ url: string }>> {
  return runAction("review.resume", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    const application = await assertManagerOwnsApplication(user.id, applicationId);
    const { status } = await prisma.application.findUniqueOrThrow({
      where: { id: applicationId },
      select: { status: true },
    });
    if (isMasked(await isBlindReview(), status)) {
      throw new AppError("Shortlist this applicant to see the resume in blind review.", 403);
    }
    const url = await createResumeSignedUrl(application.resumePath);
    return { ok: true, data: { url } };
  });
}

export type GeneratedQuestions = {
  questionSetId: string;
  questions: InterviewQuestion[];
  generatedAt: string;
};

export async function generateQuestions(
  applicationId: string,
): Promise<ActionResult<GeneratedQuestions>> {
  return runAction("review.questions", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    await assertManagerOwnsApplication(user.id, applicationId);

    const application = await prisma.application.findUniqueOrThrow({
      where: { id: applicationId },
      select: {
        parsedProfile: true,
        gaps: true,
        processingStatus: true,
        job: {
          select: {
            title: true,
            description: true,
            requiredSkills: true,
            niceToHaveSkills: true,
            minExperienceYears: true,
          },
        },
      },
    });
    const profile = parsedProfileSchema.safeParse(application.parsedProfile);
    if (application.processingStatus !== "READY" || !profile.success) {
      throw new AppError("Questions are available after the resume has been processed.");
    }

    // The row is reserved inside the rate-limit transaction, so parallel clicks are
    // counted before any AI call starts.
    const reserved = await prisma.$transaction(async (tx) => {
      await lockKey(tx, `questions:${applicationId}`);
      await assertQuestionRate(tx, applicationId);
      return tx.interviewQuestionSet.create({
        data: { applicationId, questions: [] },
        select: { id: true, createdAt: true },
      });
    });

    let questions: InterviewQuestion[];
    try {
      questions = await generateInterviewQuestions(
        application.job,
        profile.data,
        application.gaps,
        Date.now() + 52_000,
      );
      await prisma.interviewQuestionSet.update({
        where: { id: reserved.id },
        data: { questions, model: activeModelName() },
      });
    } catch (error) {
      logError("review.questions.ai", error, { applicationId });
      await prisma.interviewQuestionSet.delete({ where: { id: reserved.id } });
      throw new AppError(
        errorStatus(error) === 429
          ? "The AI service is rate limited. Try again in a few minutes."
          : "Questions could not be generated. Please try again.",
        502,
      );
    }

    revalidatePath(`/manager/applications/${applicationId}`);
    // Returned as well, so the page can show them together with the confirmation.
    return {
      ok: true,
      data: {
        questionSetId: reserved.id,
        questions,
        generatedAt: reserved.createdAt.toISOString(),
      },
      message: "Interview questions ready",
    };
  });
}
