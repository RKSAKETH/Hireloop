import "server-only";

import { AiResponseError } from "@/lib/ai/errors";
import { geminiJson } from "@/lib/ai/gemini";
import { groqJson } from "@/lib/ai/groq";
import type { StructuredRequest } from "@/lib/ai/request";
import { serverEnv } from "@/lib/env";
import { logError } from "@/lib/log";

/** The text model in use, stored next to generated content. */
export function activeModelName(): string {
  const env = serverEnv();
  return env.LLM_PROVIDER === "groq" ? env.GROQ_MODEL : env.GEMINI_MODEL;
}

// A second answer is only requested if this much time is left before the deadline.
const MIN_RETRY_MS = 8_000;

async function requestOnce<T>(request: StructuredRequest<T>): Promise<T> {
  const text =
    serverEnv().LLM_PROVIDER === "groq" ? await groqJson(request) : await geminiJson(request);

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new AiResponseError("The model did not return valid JSON");
  }

  const parsed = request.schema.safeParse(json);
  if (!parsed.success) {
    // Field paths and rules only: the answer itself can contain resume details.
    const problems = parsed.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join(".")} ${issue.code}`)
      .join(", ");
    throw new AiResponseError(`The model output did not match the schema (${problems})`);
  }
  return parsed.data;
}

/**
 * Sends the request to the provider chosen by LLM_PROVIDER and validates the answer
 * with the same zod schema that described it. Models occasionally return an unusable
 * answer, so one more is requested before giving up.
 */
export async function generateStructured<T>(request: StructuredRequest<T>): Promise<T> {
  try {
    return await requestOnce(request);
  } catch (error) {
    const timeLeft = !request.deadline || request.deadline - Date.now() >= MIN_RETRY_MS;
    if (!(error instanceof AiResponseError) || !timeLeft) throw error;
    logError("ai.generate.retry", error);
    return requestOnce(request);
  }
}
