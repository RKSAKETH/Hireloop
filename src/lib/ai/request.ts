import type { z } from "zod";

/** What is sent to the model, independent of the provider. */
export type PromptInput = {
  text: string;
  /** The resume file itself. Only Gemini reads PDFs. */
  pdf?: Uint8Array;
  /** Page images of a scanned resume, used with Groq's vision model. */
  pngImages?: Uint8Array[];
};

export type StructuredRequest<T> = {
  system: string;
  input: PromptInput;
  schema: z.ZodType<T>;
  timeoutMs: number;
  deadline?: number;
};
