import { z } from "zod";
import { QUESTION_COUNT } from "@/lib/ai/schemas";

// A scorecard is a manager's own record of how an interview answer went. It is for the
// manager alone: candidates never see it, and it never changes the ranking.

export const RATINGS = [
  { value: 1, label: "Weak" },
  { value: 2, label: "Fair" },
  { value: 3, label: "Good" },
  { value: 4, label: "Strong" },
] as const;

export const SCORE_NOTE_MAX = 1000;

export const scoreInputSchema = z.object({
  questionSetId: z.uuid(),
  questionIndex: z
    .number()
    .int()
    .min(0)
    .max(QUESTION_COUNT - 1),
  // null clears the rating
  rating: z.number().int().min(1).max(4).nullable(),
  note: z
    .string()
    .trim()
    .max(SCORE_NOTE_MAX, `Keep the note under ${SCORE_NOTE_MAX} characters`)
    .nullable(),
});

export type ScoreInput = z.infer<typeof scoreInputSchema>;
export type QuestionScore = { rating: number; note: string };

/** The average rating as a number from 1 to 4, and how many questions were rated. */
export function summarize(ratings: readonly number[], questionCount: number) {
  const rated = ratings.filter((rating) => rating >= 1 && rating <= 4);
  const average = rated.length
    ? Math.round((rated.reduce((sum, rating) => sum + rating, 0) / rated.length) * 10) / 10
    : null;
  return { rated: rated.length, total: questionCount, average };
}

export function ratingLabel(value: number): string {
  return RATINGS.find((rating) => rating.value === value)?.label ?? "";
}
