// What a manager reads when an analysis fails. Kept in one place because the automatic
// retry decides from these words whether trying again could help.

export const PROCESSING_MESSAGES = {
  notAResume: "This file does not look like a resume.",
  nothingFound: "No skills or experience could be found in this resume.",
  unreadable: "We could not read any text in this PDF.",
  tookTooLong: "Processing took too long. Try again.",
  rateLimited: "The AI service is rate limited. Try again in a few minutes.",
  unavailable: "The AI service is temporarily unavailable. Try again later.",
  generic: "Processing failed. Try again.",
} as const;

/** Failures caused by the file itself: running the analysis again gives the same answer. */
const PERMANENT: readonly string[] = [
  PROCESSING_MESSAGES.notAResume,
  PROCESSING_MESSAGES.nothingFound,
  PROCESSING_MESSAGES.unreadable,
];

export function isPermanentFailure(message: string | null): boolean {
  return message !== null && PERMANENT.includes(message);
}
