// Limits and the pure rules built on them. Kept free of server imports so the UI and
// tests can use them too.

import type { ProcessingStatus } from "@/generated/prisma/enums";

export const LIMITS = {
  applicationsPerDay: 10,
  questionRegenerationsPerHour: 3,
  reprocessAttemptsPerApplication: 5,
  messagesPerMinute: 30,
} as const;

/** The first automatic run plus the allowed manual retries. */
export const MAX_PROCESSING_ATTEMPTS = 1 + LIMITS.reprocessAttemptsPerApplication;

/** A run still unfinished after this long was cut off (functions stop at 60 seconds). */
export const STALE_PROCESSING_MS = 90_000;

export function canReprocess(
  application: {
    processingStatus: ProcessingStatus;
    processingAttempts: number;
    updatedAt: Date;
  },
  now: Date = new Date(),
): boolean {
  if (application.processingAttempts >= MAX_PROCESSING_ATTEMPTS) return false;
  if (application.processingStatus === "FAILED") return true;
  if (application.processingStatus === "READY") return false;
  return now.getTime() - application.updatedAt.getTime() > STALE_PROCESSING_MS;
}

/**
 * Regenerations used in the last hour. `recent` is how many question sets were created
 * in that window; if the application's very first set is among them it is free, because
 * it was a generation, not a regeneration.
 */
export function regenerationsUsed(recent: number, hasOlderSet: boolean): number {
  return hasOlderSet ? recent : Math.max(0, recent - 1);
}
