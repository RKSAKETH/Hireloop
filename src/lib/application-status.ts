import "server-only";

import type { ApplicationStatus } from "@/generated/prisma/enums";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { canChangeStatus, statusMessage, type Actor } from "@/lib/status";

/**
 * Changes a status, stamps `statusChangedAt` and posts the SYSTEM message that tells
 * the other side (candidates get live updates through messages only). The caller must
 * already have authorized the actor for this application.
 */
export async function changeApplicationStatus(input: {
  applicationId: string;
  actorId: string;
  actor: Actor;
  to: ApplicationStatus;
}): Promise<void> {
  const { applicationId, actorId, actor, to } = input;

  await prisma.$transaction(async (tx) => {
    const application = await tx.application.findUniqueOrThrow({
      where: { id: applicationId },
      select: { status: true, conversation: { select: { id: true } } },
    });
    if (!canChangeStatus(actor, application.status, to)) {
      throw new AppError("That status change is not allowed.", 409);
    }

    const now = new Date();
    // Matching on the old status stops two concurrent changes from both applying.
    const { count } = await tx.application.updateMany({
      where: { id: applicationId, status: application.status },
      data: { status: to, statusChangedAt: now },
    });
    if (count !== 1) {
      throw new AppError("The status just changed. Refresh the page and try again.", 409);
    }

    const conversationId = application.conversation?.id;
    if (!conversationId) return;
    await tx.message.create({
      data: {
        conversationId,
        type: "SYSTEM",
        body: statusMessage(to),
        meta: { actorId, status: to },
        createdAt: now,
      },
    });
    await tx.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: now } });
  });
}
