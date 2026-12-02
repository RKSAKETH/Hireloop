import type { ProcessingStatus } from "@/generated/prisma/enums";
import { MAX_PROCESSING_ATTEMPTS, STALE_PROCESSING_MS } from "@/lib/limits";
import { isPermanentFailure } from "@/lib/processing-messages";

// Rules for retrying an analysis that failed or was cut off, without anyone clicking.
// Pure functions, so they can be tested without a database or a clock.

/** Automatic attempts stop here, leaving the rest of the allowance for a manager's own
 * Reprocess clicks. */
export const AUTO_MAX_ATTEMPTS = 4;

/** Applications older than this are left alone: the moment for them has passed. */
export const RETRY_WINDOW_MS = 7 * 24 * 3_600_000;

const MINUTE = 60_000;
/** The wait after attempt 1, 2, 3 and so on, so a lasting outage is not hammered. */
const BACKOFF_MS = [5 * MINUTE, 15 * MINUTE, 45 * MINUTE, 3 * 60 * MINUTE] as const;

export function backoffMs(attempts: number): number {
  const index = Math.min(Math.max(attempts, 1), BACKOFF_MS.length) - 1;
  return BACKOFF_MS[index]!;
}

export type RetryCandidate = {
  id: string;
  processingStatus: ProcessingStatus;
  processingAttempts: number;
  processingError: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Whether this application is due another automatic attempt right now. */
export function isDueForRetry(candidate: RetryCandidate, now: Date): boolean {
  if (candidate.processingAttempts >= Math.min(AUTO_MAX_ATTEMPTS, MAX_PROCESSING_ATTEMPTS)) {
    return false;
  }
  if (now.getTime() - candidate.createdAt.getTime() > RETRY_WINDOW_MS) return false;
  const waited = now.getTime() - candidate.updatedAt.getTime();

  if (candidate.processingStatus === "FAILED") {
    return (
      !isPermanentFailure(candidate.processingError) &&
      waited >= backoffMs(candidate.processingAttempts)
    );
  }
  // A run still "analyzing" long after it should have ended was cut off.
  if (candidate.processingStatus === "PROCESSING") return waited > STALE_PROCESSING_MS;
  return false;
}

/** The one application to retry next: the one that has waited longest. */
export function pickNext(candidates: readonly RetryCandidate[], now: Date): string | null {
  const due = candidates
    .filter((candidate) => isDueForRetry(candidate, now))
    .sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime());
  return due[0]?.id ?? null;
}
