import { describe, expect, it } from "vitest";
import { QUESTION_COUNT } from "@/lib/ai/schemas";
import { CANDIDATE_FORBIDDEN_FIELDS, candidateApplicationSelect } from "@/lib/dto";
import { ratingLabel, scoreInputSchema, summarize } from "@/lib/scorecard";

const SET = "9188853d-015b-46c9-b5b7-af74fcc8e7b6";
const valid = { questionSetId: SET, questionIndex: 0, rating: 3, note: "Clear answer" };

describe("score input", () => {
  it("accepts a rating with a note, and a cleared rating", () => {
    expect(scoreInputSchema.safeParse(valid).success).toBe(true);
    expect(scoreInputSchema.safeParse({ ...valid, rating: null, note: null }).success).toBe(true);
  });

  it.each([
    ["rating 0", { rating: 0 }],
    ["rating 5", { rating: 5 }],
    ["a fractional rating", { rating: 2.5 }],
    ["a negative position", { questionIndex: -1 }],
    ["a position past the last question", { questionIndex: QUESTION_COUNT }],
    ["a question set that is not an id", { questionSetId: "nope" }],
    ["a note that is too long", { note: "x".repeat(1001) }],
  ])("refuses %s", (_name, patch) => {
    expect(scoreInputSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });
});

describe("summary", () => {
  it("averages the ratings given, to one decimal place", () => {
    expect(summarize([4, 3, 3], 8)).toEqual({ rated: 3, total: 8, average: 3.3 });
    expect(summarize([2], 8).average).toBe(2);
  });

  it("has no average before anything is rated", () => {
    expect(summarize([], 8)).toEqual({ rated: 0, total: 8, average: null });
  });

  it("ignores values outside the scale", () => {
    expect(summarize([0, 5, 4], 8)).toEqual({ rated: 1, total: 8, average: 4 });
  });

  it("names each rating", () => {
    expect([1, 2, 3, 4].map(ratingLabel)).toEqual(["Weak", "Fair", "Good", "Strong"]);
  });
});

describe("candidates", () => {
  it("never receive scorecards", () => {
    for (const field of ["interviewScores", "scores", "rating"]) {
      expect(CANDIDATE_FORBIDDEN_FIELDS).toContain(field);
    }
    const text = JSON.stringify(candidateApplicationSelect);
    for (const field of ["interviewScores", "scores", "rating", "questionSets"]) {
      expect(text).not.toContain(field);
    }
  });
});
