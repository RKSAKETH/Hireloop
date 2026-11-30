import { describe, expect, it } from "vitest";
import {
  calibrateSimilarity,
  overallScore,
  rankCandidate,
  RANKING_CONFIG,
  scoreExperience,
  scoreSkills,
} from "@/lib/ranking";

describe("calibrateSimilarity", () => {
  it("maps the floor to 0, the ceiling to 1 and the middle to 0.5", () => {
    expect(calibrateSimilarity(0.45)).toBe(0);
    expect(calibrateSimilarity(0.85)).toBe(1);
    expect(calibrateSimilarity(0.65)).toBeCloseTo(0.5);
  });

  it("clamps values outside the band", () => {
    expect(calibrateSimilarity(-1)).toBe(0);
    expect(calibrateSimilarity(0.99)).toBe(1);
    expect(calibrateSimilarity(Number.NaN)).toBe(0);
  });
});

describe("scoreSkills", () => {
  it("is the share of required skills found", () => {
    const result = scoreSkills({
      required: ["TypeScript", "React", "PostgreSQL", "Docker"],
      niceToHave: [],
      candidate: ["ts", "reactjs"],
    });
    expect(result.score).toBe(0.5);
    expect(result.matched).toEqual(["TypeScript", "React"]);
    expect(result.missing).toEqual(["PostgreSQL", "Docker"]);
  });

  it("gives full marks when there are no required skills", () => {
    const result = scoreSkills({ required: [], niceToHave: [], candidate: [] });
    expect(result).toEqual({ score: 1, matched: [], missing: [] });
  });

  it("adds at most a 10% bonus for nice-to-have skills", () => {
    const base = { required: ["a1", "b1"], niceToHave: ["c1", "d1"] };
    expect(scoreSkills({ ...base, candidate: ["a1", "c1"] }).score).toBeCloseTo(0.55);
    expect(scoreSkills({ ...base, candidate: ["a1", "c1", "d1"] }).score).toBeCloseTo(0.6);
  });

  it("caps the component at 1", () => {
    const result = scoreSkills({ required: ["go"], niceToHave: ["aws"], candidate: ["go", "aws"] });
    expect(result.score).toBe(1);
  });

  it("counts different spellings of one required skill once", () => {
    const result = scoreSkills({
      required: ["JavaScript", "JS", "Python"],
      niceToHave: [],
      candidate: ["javascript"],
    });
    expect(result.score).toBe(0.5);
  });
});

describe("scoreExperience", () => {
  it("is 1 when the job has no minimum", () => {
    expect(scoreExperience(0, 0)).toBe(1);
  });

  it("is proportional below the minimum and capped above it", () => {
    expect(scoreExperience(2, 4)).toBe(0.5);
    expect(scoreExperience(10, 4)).toBe(1);
  });

  it("never goes negative or NaN", () => {
    expect(scoreExperience(-3, 4)).toBe(0);
    expect(scoreExperience(Number.NaN, 4)).toBe(0);
  });
});

describe("overallScore", () => {
  it("uses weights that add up to 1", () => {
    const { similarity, skills, experience } = RANKING_CONFIG.weights;
    expect(similarity + skills + experience).toBeCloseTo(1);
  });

  it("applies 50 / 35 / 15", () => {
    expect(overallScore({ similarity: 1, skills: 0, experience: 0 })).toBe(50);
    expect(overallScore({ similarity: 0, skills: 1, experience: 0 })).toBe(35);
    expect(overallScore({ similarity: 0, skills: 0, experience: 1 })).toBe(15);
    expect(overallScore({ similarity: 1, skills: 1, experience: 1 })).toBe(100);
  });
});

describe("rankCandidate", () => {
  it("combines every component", () => {
    const result = rankCandidate({
      cosineSimilarity: 0.65,
      requiredSkills: ["react", "node.js"],
      niceToHaveSkills: [],
      minExperienceYears: 4,
      candidateSkills: ["React"],
      candidateExperienceYears: 2,
    });
    // 100 * (0.5*0.5 + 0.35*0.5 + 0.15*0.5)
    expect(result.overallScore).toBe(50);
    expect(result.missingSkills).toEqual(["node.js"]);
  });
});
