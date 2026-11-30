import { z } from "zod";
import { uuidSchema } from "@/lib/ids";

export const COVER_NOTE_MAX = 2000;
export const MANAGER_NOTES_MAX = 5000;

export const applicationInputSchema = z.object({
  jobId: uuidSchema,
  coverNote: z
    .string()
    .trim()
    .max(COVER_NOTE_MAX, `The cover note must be at most ${COVER_NOTE_MAX} characters`)
    .default("")
    .transform((value) => value || null),
});

export const managerNotesSchema = z
  .string()
  .trim()
  .max(MANAGER_NOTES_MAX, `Notes must be at most ${MANAGER_NOTES_MAX} characters`)
  .transform((value) => value || null);

const MAX_FILE_NAME = 150;

/** The original file name is kept for display only; it is never used in a path. */
export function displayFileName(name: string): string {
  const printable = [...name]
    .filter((char) => (char.codePointAt(0) ?? 0) >= 32 && char.codePointAt(0) !== 127)
    .join("")
    .trim();
  return printable.slice(0, MAX_FILE_NAME) || "resume.pdf";
}

// Invalid filter values in the URL fall back to "no filter".
export const applicantFilterSchema = z.object({
  status: z
    .enum(["SUBMITTED", "SHORTLISTED", "INTERVIEWING", "OFFERED", "REJECTED", "WITHDRAWN"])
    .optional()
    .catch(undefined),
  minScore: z.coerce.number().min(0).max(100).optional().catch(undefined),
  skill: z.string().trim().max(50).catch(""),
  q: z.string().trim().max(100).catch(""),
  sort: z.enum(["score", "newest", "oldest"]).catch("score"),
});
