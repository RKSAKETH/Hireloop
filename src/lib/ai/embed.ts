import "server-only";

import { AiResponseError, callTimeout } from "@/lib/ai/errors";
import { genAI } from "@/lib/ai/gemini";
import { withRetry } from "@/lib/ai/retry";
import { serverEnv } from "@/lib/env";

export const EMBEDDING_DIMENSIONS = 768;

export type EmbeddingTask = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

/** Scales a vector to length 1. Truncated gemini-embedding-001 output is not normalized. */
export function l2Normalize(vector: number[]): number[] {
  const length = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return length === 0 ? vector : vector.map((value) => value / length);
}

/**
 * gemini-embedding-001 takes the task as `taskType`; gemini-embedding-2 rejects that
 * field and expects the task written into the text instead.
 */
export function embeddingRequest(model: string, text: string, task: EmbeddingTask) {
  if (model.startsWith("gemini-embedding-2")) {
    const contents =
      task === "RETRIEVAL_QUERY"
        ? `task: search result | query: ${text}`
        : `title: none | text: ${text}`;
    return { model, contents, config: { outputDimensionality: EMBEDDING_DIMENSIONS } };
  }
  return {
    model,
    contents: text,
    config: { outputDimensionality: EMBEDDING_DIMENSIONS, taskType: task },
  };
}

export async function embedText(
  text: string,
  task: EmbeddingTask,
  deadline?: number,
): Promise<number[]> {
  const request = embeddingRequest(serverEnv().GEMINI_EMBEDDING_MODEL, text, task);

  const response = await withRetry(
    () =>
      genAI().models.embedContent({
        ...request,
        config: {
          ...request.config,
          httpOptions: { timeout: callTimeout(10_000, deadline) },
        },
      }),
    { deadline },
  );

  const values = response.embeddings?.[0]?.values;
  if (values?.length !== EMBEDDING_DIMENSIONS || !values.every(Number.isFinite)) {
    throw new AiResponseError("Unexpected embedding response");
  }
  return l2Normalize(values);
}
