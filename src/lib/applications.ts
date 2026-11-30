import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { AppError, NotFoundError } from "@/lib/errors";
import { logError } from "@/lib/log";
import { prisma } from "@/lib/prisma";
import { assertApplicationRate, lockKey } from "@/lib/rate-limit";
import { resumeStoragePath, uploadResume } from "@/lib/storage";

const ALREADY_APPLIED = "You have already applied to this job.";

/**
 * Creates the application (status PENDING) with its conversation, then stores the
 * resume. If the upload fails the application is removed so the candidate can retry.
 */
export async function createApplication(input: {
  candidateId: string;
  jobId: string;
  coverNote: string | null;
  fileName: string;
  bytes: Uint8Array;
}): Promise<string> {
  const { candidateId, jobId } = input;
  const id = crypto.randomUUID();
  const resumePath = resumeStoragePath(candidateId, id);

  try {
    await prisma.$transaction(async (tx) => {
      await lockKey(tx, `apply:${candidateId}`);

      const job = await tx.job.findFirst({
        where: { id: jobId, status: "OPEN" },
        select: { managerId: true },
      });
      if (!job) throw new NotFoundError();

      const existing = await tx.application.findUnique({
        where: { jobId_candidateId: { jobId, candidateId } },
        select: { id: true },
      });
      if (existing) throw new AppError(ALREADY_APPLIED, 409);

      await assertApplicationRate(tx, candidateId);

      await tx.application.create({
        data: {
          id,
          jobId,
          candidateId,
          coverNote: input.coverNote,
          resumePath,
          resumeFileName: input.fileName,
          conversation: { create: { managerId: job.managerId, candidateId } },
        },
      });
    });
  } catch (error) {
    // The unique constraint is the final guard against duplicates.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(ALREADY_APPLIED, 409);
    }
    throw error;
  }

  try {
    await uploadResume(resumePath, input.bytes);
  } catch (error) {
    await prisma.application
      .delete({ where: { id } })
      .catch((cleanupError: unknown) => logError("apply.cleanup", cleanupError));
    throw error;
  }

  return id;
}
