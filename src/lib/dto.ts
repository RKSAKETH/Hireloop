import type { Prisma } from "@/generated/prisma/client";

// Candidate-facing and manager-facing queries use separate select objects. Candidate
// data is also rebuilt field by field, so adding a column to the database can never
// leak it to candidates by accident.

/** Columns and relations a candidate must never receive. */
export const CANDIDATE_FORBIDDEN_FIELDS = [
  "overallScore",
  "similarityScore",
  "skillScore",
  "experienceScore",
  "scoreExplanation",
  "summary",
  "strengths",
  "gaps",
  "matchedSkills",
  "missingSkills",
  "parsedProfile",
  "managerNotes",
  "suspiciousContent",
  "processingStatus",
  "processingError",
  "processingAttempts",
  "embedding",
  "questionSets",
  "questions",
  "interviewScores",
  "scores",
  "rating",
] as const;

export const candidateApplicationSelect = {
  id: true,
  status: true,
  statusChangedAt: true,
  createdAt: true,
  coverNote: true,
  resumeFileName: true,
  job: {
    select: {
      title: true,
      slug: true,
      status: true,
      description: true,
      location: true,
      workMode: true,
      employmentType: true,
      manager: { select: { companyName: true, fullName: true } },
    },
  },
  conversation: { select: { id: true } },
} satisfies Prisma.ApplicationSelect;

export type CandidateApplicationRow = Prisma.ApplicationGetPayload<{
  select: typeof candidateApplicationSelect;
}>;

export function toCandidateApplicationDTO(row: CandidateApplicationRow) {
  const { job } = row;
  return {
    id: row.id,
    status: row.status,
    statusChangedAt: row.statusChangedAt,
    appliedAt: row.createdAt,
    coverNote: row.coverNote,
    resumeFileName: row.resumeFileName,
    conversationId: row.conversation?.id ?? null,
    job: {
      title: job.title,
      slug: job.slug,
      status: job.status,
      description: job.description,
      location: job.location,
      workMode: job.workMode,
      employmentType: job.employmentType,
      companyName: job.manager.companyName,
      managerName: job.manager.fullName,
    },
  };
}

export type CandidateApplicationDTO = ReturnType<typeof toCandidateApplicationDTO>;

/** Fields visible to anyone browsing jobs. No manager ids or internal data. */
export const publicJobSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  location: true,
  workMode: true,
  employmentType: true,
  requiredSkills: true,
  niceToHaveSkills: true,
  minExperienceYears: true,
  createdAt: true,
  manager: { select: { companyName: true } },
} satisfies Prisma.JobSelect;

export const managerApplicantSelect = {
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  processingStatus: true,
  processingAttempts: true,
  processingError: true,
  suspiciousContent: true,
  overallScore: true,
  similarityScore: true,
  skillScore: true,
  experienceScore: true,
  matchedSkills: true,
  missingSkills: true,
  candidate: { select: { fullName: true, headline: true } },
} satisfies Prisma.ApplicationSelect;

export type ManagerApplicantRow = Prisma.ApplicationGetPayload<{
  select: typeof managerApplicantSelect;
}>;

export const managerApplicationDetailSelect = {
  ...managerApplicantSelect,
  coverNote: true,
  resumeFileName: true,
  parsedProfile: true,
  summary: true,
  strengths: true,
  gaps: true,
  managerNotes: true,
  candidate: {
    select: {
      fullName: true,
      email: true,
      headline: true,
      phone: true,
      linkedinUrl: true,
      githubUrl: true,
    },
  },
  job: { select: { id: true, title: true, minExperienceYears: true } },
  conversation: { select: { id: true } },
} satisfies Prisma.ApplicationSelect;
