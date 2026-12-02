/**
 * The job a recruiter is looking at on Overview, Messages and Insights. Remembered in a
 * cookie, and always checked against the recruiter's own jobs before it is used.
 */
export const SCOPE_COOKIE = "hl_scope";

export type ScopeJob = { id: string; title: string; status: "DRAFT" | "OPEN" | "CLOSED" };

/** The chosen job, if the cookie names one of these jobs. Anything else means all jobs. */
export function pickScope<T extends { id: string }>(
  jobs: readonly T[],
  wanted: string | null | undefined,
): T | null {
  if (!wanted) return null;
  return jobs.find((job) => job.id === wanted) ?? null;
}

/** An application filter for one recruiter, narrowed to a job when one is chosen. */
export function applicationScope(managerId: string, jobId: string | null) {
  return { job: { managerId }, ...(jobId ? { jobId } : {}) };
}
