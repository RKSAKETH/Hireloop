import { matchSkills } from "@/lib/skills";

// Pure scoring functions. Every number shown to a manager is computed here; the
// language model never produces or influences a score directly.

export const RANKING_CONFIG = {
  weights: { similarity: 0.5, skills: 0.35, experience: 0.15 },
  /**
   * Embedding cosine similarity between a job and a resume clusters in a narrow band:
   * unrelated text still scores around 0.5 and a very good match rarely passes 0.85.
   * Using the raw value would compress all candidates together, so the band
   * [SIM_FLOOR, SIM_CEIL] is stretched to 0..1. Tune these if you change models.
   */
  similarity: { floor: 0.45, ceil: 0.85 },
  /** Nice-to-have skills can add at most this much to the skills component. */
  niceToHaveMaxBonus: 0.1,
} as const;

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function calibrateSimilarity(cosine: number): number {
  const { floor, ceil } = RANKING_CONFIG.similarity;
  return clamp01((cosine - floor) / (ceil - floor));
}

export function scoreSkills(input: {
  required: readonly string[];
  niceToHave: readonly string[];
  candidate: readonly string[];
}): { score: number; matched: string[]; missing: string[] } {
  const required = matchSkills(input.required, input.candidate);
  const nice = matchSkills(input.niceToHave, input.candidate);

  const requiredCount = required.matched.length + required.missing.length;
  // With no required skills there is nothing to miss.
  const base = requiredCount === 0 ? 1 : required.matched.length / requiredCount;

  const niceCount = nice.matched.length + nice.missing.length;
  const bonus =
    niceCount === 0 ? 0 : RANKING_CONFIG.niceToHaveMaxBonus * (nice.matched.length / niceCount);

  return { score: clamp01(base + bonus), matched: required.matched, missing: required.missing };
}

export function scoreExperience(years: number, minimumYears: number): number {
  if (minimumYears <= 0) return 1;
  return clamp01(years / minimumYears);
}

/** Weighted total on a 0..100 scale, rounded to one decimal. */
export function overallScore(parts: {
  similarity: number;
  skills: number;
  experience: number;
}): number {
  const { weights } = RANKING_CONFIG;
  const total =
    weights.similarity * clamp01(parts.similarity) +
    weights.skills * clamp01(parts.skills) +
    weights.experience * clamp01(parts.experience);
  return Math.round(total * 1000) / 10;
}

export function rankCandidate(input: {
  cosineSimilarity: number;
  requiredSkills: readonly string[];
  niceToHaveSkills: readonly string[];
  minExperienceYears: number;
  candidateSkills: readonly string[];
  candidateExperienceYears: number;
}) {
  const similarityScore = calibrateSimilarity(input.cosineSimilarity);
  const skills = scoreSkills({
    required: input.requiredSkills,
    niceToHave: input.niceToHaveSkills,
    candidate: input.candidateSkills,
  });
  const experienceScore = scoreExperience(input.candidateExperienceYears, input.minExperienceYears);

  return {
    similarityScore,
    skillScore: skills.score,
    experienceScore,
    overallScore: overallScore({
      similarity: similarityScore,
      skills: skills.score,
      experience: experienceScore,
    }),
    matchedSkills: skills.matched,
    missingSkills: skills.missing,
  };
}
