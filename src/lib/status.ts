import type { ApplicationStatus } from "@/generated/prisma/enums";
import { APPLICATION_STATUS_LABELS } from "@/lib/format";

export type Actor = "MANAGER" | "CANDIDATE";

/** Statuses a manager can set. Every change is a human action: nothing is automatic. */
export const MANAGER_STATUSES = [
  "SUBMITTED",
  "SHORTLISTED",
  "INTERVIEWING",
  "OFFERED",
  "REJECTED",
] as const satisfies readonly ApplicationStatus[];

export function canChangeStatus(
  actor: Actor,
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  // Withdrawal is final.
  if (from === to || from === "WITHDRAWN") return false;
  if (actor === "CANDIDATE") return to === "WITHDRAWN" && from !== "REJECTED";
  return (MANAGER_STATUSES as readonly ApplicationStatus[]).includes(to);
}

export function statusMessage(to: ApplicationStatus): string {
  return to === "WITHDRAWN"
    ? "The candidate withdrew this application."
    : `Application status changed to ${APPLICATION_STATUS_LABELS[to]}.`;
}
