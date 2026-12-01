import "server-only";

import { GoogleGenAI } from "@google/genai";
import { AiResponseError, callTimeout } from "@/lib/ai/errors";
import type { StructuredRequest } from "@/lib/ai/request";
import { withRetry } from "@/lib/ai/retry";
import { toResponseSchema } from "@/lib/ai/schemas";
import { serverEnv } from "@/lib/env";

let client: GoogleGenAI | undefined;

export function genAI(): GoogleGenAI {
  // The SDK defaults to v1, which rejects the document and text input blocks used for PDFs.
  client ??= new GoogleGenAI({ apiKey: serverEnv().GEMINI_API_KEY, apiVersion: "v1beta" });
  return client;
}

/**
 * One request through the Interactions API with the response constrained by a JSON
 * schema. Returns the raw JSON text.
 */
export async function geminiJson<T>(request: StructuredRequest<T>): Promise<string> {
  const model = serverEnv().GEMINI_MODEL;
  const { text, pdf } = request.input;

  const interaction = await withRetry(
    () =>
      genAI().interactions.create(
        {
          model,
          system_instruction: request.system,
          input: pdf
            ? [
                {
                  type: "document",
                  mime_type: "application/pdf",
                  data: Buffer.from(pdf).toString("base64"),
                },
                { type: "text", text },
              ]
            : text,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: toResponseSchema(request.schema),
          },
          generation_config: { thinking_level: "low" },
          // Resumes are personal data: do not keep the request on Google's side.
          store: false,
        },
        // The SDK retries on its own by default; withRetry is the only retry layer here.
        { maxRetries: 0, timeout: callTimeout(request.timeoutMs, request.deadline) },
      ),
    { deadline: request.deadline },
  );

  if (interaction.status !== "completed" || !interaction.output_text) {
    throw new AiResponseError(`Interaction ended with status ${interaction.status}`);
  }
  return interaction.output_text;
}
