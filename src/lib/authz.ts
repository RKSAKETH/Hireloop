import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";
import { NotFoundError } from "@/lib/errors";
import { isUuid } from "@/lib/ids";
import { prisma } from "@/lib/prisma";

// Ownership and participant checks. Each one puts the owner into the WHERE clause, so
// "does not exist" and "belongs to someone else" are indistinguishable (404, never 403).
// They return only what callers need to act, never scores or notes. `cache` lets a layout
// and its page share one query; it has no effect outside rendering, so actions always
// query again.

export const assertManagerOwnsJob = cache(async (managerId: string, jobId: string) => {
  const job = isUuid(jobId)
    ? await prisma.job.findFirst({
        where: { id: jobId, managerId },
        select: { id: true, slug: true, title: true, status: true },
      })
    : null;
  if (!job) throw new NotFoundError();
  return job;
});

export const assertManagerOwnsApplication = cache(
  async (managerId: string, applicationId: string) => {
    const application = isUuid(applicationId)
      ? await prisma.application.findFirst({
          where: { id: applicationId, job: { managerId } },
          select: {
            id: true,
            jobId: true,
            status: true,
            resumePath: true,
            processingStatus: true,
            processingAttempts: true,
            updatedAt: true,
          },
        })
      : null;
    if (!application) throw new NotFoundError();
    return application;
  },
);

export const assertCandidateOwnsApplication = cache(
  async (candidateId: string, applicationId: string) => {
    const application = isUuid(applicationId)
      ? await prisma.application.findFirst({
          where: { id: applicationId, candidateId },
          select: { id: true, jobId: true, status: true },
        })
      : null;
    if (!application) throw new NotFoundError();
    return application;
  },
);

export async function assertConversationParticipant(userId: string, conversationId: string) {
  const conversation = isUuid(conversationId)
    ? await prisma.conversation.findFirst({
        where: { id: conversationId, OR: [{ managerId: userId }, { candidateId: userId }] },
        select: {
          id: true,
          applicationId: true,
          managerId: true,
          candidateId: true,
          application: { select: { status: true, job: { select: { title: true } } } },
        },
      })
    : null;
  if (!conversation) throw new NotFoundError();
  return {
    ...conversation,
    side: conversation.managerId === userId ? ("MANAGER" as const) : ("CANDIDATE" as const),
  };
}

/** For pages: turns a failed ownership check into the 404 page. */
export async function orNotFound<T>(check: Promise<T>): Promise<T> {
  try {
    return await check;
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
