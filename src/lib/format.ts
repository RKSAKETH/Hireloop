import type {
  ApplicationStatus,
  EmploymentType,
  JobStatus,
  ProcessingStatus,
  WorkMode,
} from "@/generated/prisma/enums";

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  SUBMITTED: "Submitted",
  SHORTLISTED: "Shortlisted",
  INTERVIEWING: "Interviewing",
  OFFERED: "Offered",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

export const PROCESSING_STATUS_LABELS: Record<ProcessingStatus, string> = {
  PENDING: "Queued",
  PROCESSING: "Analyzing",
  READY: "Ready",
  FAILED: "Failed",
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  DRAFT: "Draft",
  OPEN: "Open",
  CLOSED: "Closed",
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ONSITE: "On-site",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

// A fixed time zone keeps server and client output identical.
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(date: Date | string): string {
  return dateFormat.format(new Date(date));
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}
