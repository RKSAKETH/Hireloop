import { toJobRelevantProfile } from "@/lib/ai/sanitize";
import type { ParsedProfile } from "@/lib/ai/schemas";
import type { ApplicationStatus } from "@/generated/prisma/enums";

// Blind review hides who a candidate is until the manager has shortlisted them. It is a
// fairness aid the manager chooses to use and can switch off, not an access control.

export const BLIND_COOKIE = "hl_blind";

const REVEALED: readonly ApplicationStatus[] = ["SHORTLISTED", "INTERVIEWING", "OFFERED"];

/** True when this applicant's identity must not be sent to the manager's browser. */
export function isMasked(blind: boolean, status: ApplicationStatus): boolean {
  return blind && !REVEALED.includes(status);
}

/** A stable stand-in, so the same applicant is recognisable between screens. */
export function maskedName(applicationId: string): string {
  return `Candidate ${applicationId.replaceAll("-", "").slice(-4).toUpperCase()}`;
}

export function displayName(
  blind: boolean,
  application: { id: string; status: ApplicationStatus },
  fullName: string,
): string {
  return isMasked(blind, application.status) ? maskedName(application.id) : fullName;
}

/** The job-relevant parts of a resume, without anything that says who wrote it. */
export function blindProfile(profile: ParsedProfile): ParsedProfile {
  const relevant = toJobRelevantProfile(profile);
  return {
    ...profile,
    fullName: null,
    email: null,
    phone: null,
    location: null,
    headline: null,
    summary: null,
    links: [],
    skills: relevant.skills,
    experience: relevant.experience.map((role) => ({
      ...role,
      company: null,
      startDate: null,
      endDate: null,
    })),
    projects: relevant.projects,
    education: relevant.education.map((entry) => ({ ...entry, institution: null, year: null })),
  };
}
