import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { LIMITS, regenerationsUsed } from "@/lib/limits";

// Limits are counted in the database (no Redis). Each check must run in the same
// transaction as the insert it protects, after taking the lock, so that parallel
// requests cannot all pass the count before any of them writes.

type Tx = Prisma.TransactionClient;

const HOUR_MS = 60 * 60 * 1000;

/** Serializes transactions that use the same key. Released when the transaction ends. */
export async function lockKey(tx: Tx, key: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
}

export async function assertApplicationRate(tx: Tx, candidateId: string): Promise<void> {
  const count = await tx.application.count({
    where: { candidateId, createdAt: { gt: new Date(Date.now() - 24 * HOUR_MS) } },
  });
  if (count >= LIMITS.applicationsPerDay) {
    throw new AppError(
      `You can apply to at most ${LIMITS.applicationsPerDay} jobs per day. Try again tomorrow.`,
      429,
    );
  }
}

export async function assertMessageRate(tx: Tx, senderId: string): Promise<void> {
  const count = await tx.message.count({
    // System notes about status changes are not typed messages.
    where: { senderId, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (count >= LIMITS.messagesPerMinute) {
    throw new AppError("You are sending messages too quickly. Wait a minute.", 429);
  }
}

export async function assertQuestionRate(tx: Tx, applicationId: string): Promise<void> {
  const since = new Date(Date.now() - HOUR_MS);
  const [recent, older] = await Promise.all([
    tx.interviewQuestionSet.count({ where: { applicationId, createdAt: { gt: since } } }),
    tx.interviewQuestionSet.count({ where: { applicationId, createdAt: { lte: since } } }),
  ]);
  if (regenerationsUsed(recent, older > 0) >= LIMITS.questionRegenerationsPerHour) {
    throw new AppError(
      `Questions can be regenerated ${LIMITS.questionRegenerationsPerHour} times per hour.`,
      429,
    );
  }
}
