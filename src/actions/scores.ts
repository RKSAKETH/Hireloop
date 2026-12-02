"use server";

import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { requireRoleForWrite } from "@/lib/auth";
import { assertManagerOwnsApplication } from "@/lib/authz";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { scoreInputSchema } from "@/lib/scorecard";
import { z } from "zod";

/**
 * Saves, changes or clears the rating and note for one question. The question set must
 * belong to an application on one of this manager's own jobs.
 */
export async function setQuestionScore(
  applicationId: string,
  input: unknown,
): Promise<ActionResult> {
  return runAction("review.score", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    await assertManagerOwnsApplication(user.id, applicationId);
    const data = scoreInputSchema.parse(input);

    const set = await prisma.interviewQuestionSet.findFirst({
      where: { id: data.questionSetId, applicationId, model: { not: null } },
      select: { id: true, questions: true },
    });
    if (!set) throw new AppError("These questions are no longer current. Refresh the page.", 404);
    const count = z.array(z.unknown()).safeParse(set.questions);
    if (!count.success || data.questionIndex >= count.data.length) {
      throw new AppError("That question does not exist.", 404);
    }

    const key = {
      questionSetId_questionIndex: {
        questionSetId: set.id,
        questionIndex: data.questionIndex,
      },
    };
    if (data.rating === null) {
      // Clearing the rating clears the note with it.
      await prisma.interviewScore.deleteMany({
        where: { questionSetId: set.id, questionIndex: data.questionIndex },
      });
    } else {
      await prisma.interviewScore.upsert({
        where: key,
        create: {
          questionSetId: set.id,
          questionIndex: data.questionIndex,
          rating: data.rating,
          note: data.note || null,
          authorId: user.id,
        },
        update: { rating: data.rating, note: data.note || null, authorId: user.id },
      });
    }
    // No revalidation: the panel already shows what was saved, and it should keep its
    // place while the manager is typing.
    return { ok: true, data: undefined };
  });
}
