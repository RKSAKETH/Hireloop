import "server-only";

import { GoogleGenAI, type Interactions } from "@google/genai";
import type { z } from "zod";
import { withRetry } from "@/lib/ai/retry";
import { toResponseSchema } from "@/lib/ai/schemas";
import { serverEnv } from "@/lib/env";

let client: GoogleGenAI | undefined;

export function genAI(): GoogleGenAI {
  client ??= new GoogleGenAI({ apiKey: serverEnv().GEMINI_API_KEY });
  return client;
}

/** The model answered, but not with usable output. */
export class AiResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiResponseError";
  }
}

/** The time budget ran out before a call could start. */
export class AiTimeoutError extends Error {
  constructor() {
    super("No time left for the AI request");
    this.name = "AiTimeoutError";
  }
}

/** Time allowed for one call: its own limit, cut short by the overall deadline. */
export function callTimeout(timeoutMs: number, deadline?: number): number {
  const remaining = deadline ? deadline - Date.now() : timeoutMs;
  if (remaining < 1_000) throw new AiTimeoutError();
  return Math.min(timeoutMs, remaining);
}

/**
 * One structured-output request through the Interactions API: the response is
 * constrained by a JSON schema, then validated again with the same zod schema.
 */
export async function generateStructured<T>(options: {
  system: string;
  input: Interactions.CreateModelInteractionParamsNonStreaming["input"];
  schema: z.ZodType<T>;
  timeoutMs: number;
  deadline?: number;
}): Promise<T> {
  const model = serverEnv().GEMINI_MODEL;

  const interaction = await withRetry(
    () =>
      genAI().interactions.create(
        {
          model,
          system_instruction: options.system,
          input: options.input,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: toResponseSchema(options.schema),
          },
          generation_config: { thinking_level: "low" },
          // Resumes are personal data: do not keep the request on Google's side.
          store: false,
        },
        // The SDK retries on its own by default; withRetry is the only retry layer here.
        { maxRetries: 0, timeout: callTimeout(options.timeoutMs, options.deadline) },
      ),
    { deadline: options.deadline },
  );

  if (interaction.status !== "completed" || !interaction.output_text) {
    throw new AiResponseError(`Interaction ended with status ${interaction.status}`);
  }

  let json: unknown;
  try {
    json = JSON.parse(interaction.output_text);
  } catch {
    throw new AiResponseError("The model did not return valid JSON");
  }

  const parsed = options.schema.safeParse(json);
  if (!parsed.success) throw new AiResponseError("The model output did not match the schema");
  return parsed.data;
}
