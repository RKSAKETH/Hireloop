import { describe, expect, it } from "vitest";
import {
  CANDIDATE_FORBIDDEN_FIELDS,
  candidateApplicationSelect,
  publicJobSelect,
  toCandidateApplicationDTO,
  type CandidateApplicationRow,
} from "@/lib/dto";

/** Every object key at any depth. */
function allKeys(value: unknown): string[] {
  if (typeof value !== "object" || value === null || value instanceof Date) return [];
  return Object.entries(value).flatMap(([key, nested]) => [key, ...allKeys(nested)]);
}

const forbidden = new Set<string>(CANDIDATE_FORBIDDEN_FIELDS);
const leaked = (value: unknown) => allKeys(value).filter((key) => forbidden.has(key));

const row: CandidateApplicationRow = {
  id: "app",
  status: "SHORTLISTED",
  statusChangedAt: new Date("2026-01-02"),
  createdAt: new Date("2026-01-01"),
  coverNote: "Hello",
  resumeFileName: "cv.pdf",
  conversation: { id: "conversation" },
  job: {
    title: "Engineer",
    slug: "engineer-abc123",
    status: "OPEN",
    description: "Build things",
    location: null,
    workMode: "REMOTE",
    employmentType: "FULL_TIME",
    manager: { companyName: "Acme", fullName: "Sam" },
  },
};

describe("candidate data", () => {
  it("covers every field the spec forbids", () => {
    for (const field of [
      "overallScore",
      "similarityScore",
      "skillScore",
      "experienceScore",
      "scoreExplanation",
      "summary",
      "matchedSkills",
      "missingSkills",
      "parsedProfile",
      "managerNotes",
      "questions",
    ]) {
      expect(forbidden.has(field)).toBe(true);
    }
  });

  it("never selects a forbidden column", () => {
    expect(leaked(candidateApplicationSelect)).toEqual([]);
    expect(leaked(publicJobSelect)).toEqual([]);
  });

  it("drops forbidden values even if a query returned them", () => {
    const polluted = {
      ...row,
      overallScore: 91,
      similarityScore: 0.8,
      skillScore: 1,
      experienceScore: 1,
      summary: "secret",
      strengths: ["secret"],
      matchedSkills: ["secret"],
      missingSkills: ["secret"],
      parsedProfile: { fullName: "secret" },
      managerNotes: "secret",
      questionSets: [{ questions: ["secret"] }],
      job: { ...row.job, managerNotes: "secret" },
    };
    const dto = toCandidateApplicationDTO(polluted);
    expect(leaked(dto)).toEqual([]);
    expect(JSON.stringify(dto)).not.toContain("secret");
  });

  it("keeps what the candidate needs", () => {
    expect(toCandidateApplicationDTO(row)).toMatchObject({
      id: "app",
      status: "SHORTLISTED",
      conversationId: "conversation",
      job: { title: "Engineer", companyName: "Acme" },
    });
  });
});
