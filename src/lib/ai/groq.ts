import "server-only";

import { z } from "zod";
import { AiResponseError, AiTimeoutError, callTimeout } from "@/lib/ai/errors";
import type { StructuredRequest } from "@/lib/ai/request";
import { withRetry } from "@/lib/ai/retry";
import { toResponseSchema } from "@/lib/ai/schemas";
import { serverEnv } from "@/lib/env";

// Chat Completions, because Groq marks its Responses API as beta.
// https://console.groq.com/docs/api-reference#chat-create
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

// The free plan allows about 8,000 tokens a minute, so the output is capped.
const MAX_COMPLETION_TOKENS = 4_000;
const MAX_VISION_COMPLETION_TOKENS = 3_000;

export class GroqError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** How long Groq asked us to wait, from the `retry-after` header. */
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "GroqError";
  }
}

const completionSchema = z.object({
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullish(),
        message: z.object({ content: z.string().nullish() }),
      }),
    )
    .min(1),
});

const errorSchema = z.object({ error: z.object({ message: z.string() }) });

type JsonSchema = Record<string, unknown>;

// Zod re-validates these limits afterwards, so they are not needed in the request.
const UNSENT_KEYWORDS = new Set(["minLength", "maxLength", "minItems", "maxItems"]);

/** Strict mode requires every property to be listed and no extra properties. */
export function toStrictSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toStrictSchema);
  if (typeof node !== "object" || node === null) return node;

  const result: JsonSchema = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "properties") {
      // Property names are data, so they must not be filtered like schema keywords.
      result[key] = Object.fromEntries(
        Object.entries(value as JsonSchema).map(([name, child]) => [name, toStrictSchema(child)]),
      );
    } else if (!UNSENT_KEYWORDS.has(key)) {
      result[key] = toStrictSchema(value);
    }
  }
  if (result.properties) {
    result.required = Object.keys(result.properties as JsonSchema);
    result.additionalProperties = false;
  }
  return result;
}

export function groqRequestBody<T>(
  request: StructuredRequest<T>,
  models: { text: string; vision: string },
) {
  const images = request.input.pngImages ?? [];
  const model = images.length ? models.vision : models.text;
  const schema = toStrictSchema(toResponseSchema(request.schema));
  const isGptOss = model.startsWith("openai/gpt-oss");
  // Other models, including the vision model, use JSON mode with the schema in the prompt.
  const strict = isGptOss && images.length === 0;

  return {
    model,
    messages: [
      {
        role: "system",
        content: strict
          ? request.system
          : `${request.system}\nReply with only a JSON object that matches this JSON Schema:\n${JSON.stringify(schema)}`,
      },
      {
        role: "user",
        content: images.length
          ? [
              { type: "text", text: request.input.text },
              ...images.map((png) => ({
                type: "image_url",
                image_url: { url: `data:image/png;base64,${Buffer.from(png).toString("base64")}` },
              })),
            ]
          : request.input.text,
      },
    ],
    response_format: strict
      ? { type: "json_schema", json_schema: { name: "result", strict: true, schema } }
      : { type: "json_object" },
    temperature: 0.2,
    max_completion_tokens: images.length ? MAX_VISION_COMPLETION_TOKENS : MAX_COMPLETION_TOKENS,
    // Allowed values differ per model.
    ...(isGptOss ? { reasoning_effort: "low", include_reasoning: false } : {}),
    ...(model.startsWith("qwen/") ? { reasoning_effort: "none" } : {}),
  };
}

async function send(body: string, apiKey: string, timeoutMs: number): Promise<string> {
  let response: Response;
  let payload: unknown;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    payload = await response.json().catch(() => null);
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") throw new AiTimeoutError();
    throw error;
  }

  if (!response.ok) {
    const parsed = errorSchema.safeParse(payload);
    const seconds = Number(response.headers.get("retry-after"));
    throw new GroqError(
      `${response.status} ${parsed.success ? parsed.data.error.message : "Groq request failed"}`,
      response.status,
      seconds > 0 ? seconds * 1_000 : undefined,
    );
  }

  const completion = completionSchema.safeParse(payload);
  const choice = completion.success ? completion.data.choices[0] : undefined;
  if (!choice?.message.content || choice.finish_reason === "length") {
    throw new AiResponseError(`Groq response ended with ${choice?.finish_reason ?? "no content"}`);
  }
  return choice.message.content;
}

/** One structured request to Groq. Returns the raw JSON text. */
export async function groqJson<T>(request: StructuredRequest<T>): Promise<string> {
  const env = serverEnv();
  const apiKey = env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not set");

  const body = JSON.stringify(
    groqRequestBody(request, { text: env.GROQ_MODEL, vision: env.GROQ_VISION_MODEL }),
  );

  return withRetry(() => send(body, apiKey, callTimeout(request.timeoutMs, request.deadline)), {
    deadline: request.deadline,
  });
}
