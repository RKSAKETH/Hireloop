import { afterEach, describe, expect, it, vi } from "vitest";
import { generateScannedResumeFixture } from "./stubs/scanned-pdf";
import { scannedPageImages } from "@/lib/ai/extract";
import { GroqError, groqRequestBody, toStrictSchema } from "@/lib/ai/groq";
import { withRetry } from "@/lib/ai/retry";
import { parsedProfileSchema, questionSetSchema, toResponseSchema } from "@/lib/ai/schemas";
import { parseEnv, serverSchema } from "@/lib/env";

const models = { text: "openai/gpt-oss-120b", vision: "qwen/qwen3.8-27b" };
const request = {
  system: "Extract.",
  input: { text: "resume text" },
  schema: parsedProfileSchema,
  timeoutMs: 1_000,
};

/** Every object schema inside a JSON Schema. */
function objects(node: unknown): Record<string, unknown>[] {
  if (typeof node !== "object" || node === null) return [];
  const own = "properties" in node ? [node as Record<string, unknown>] : [];
  return [...own, ...Object.values(node).flatMap(objects)];
}

afterEach(() => vi.restoreAllMocks());

describe("Groq requests", () => {
  it("meets the strict mode rules at every level", () => {
    for (const schema of [parsedProfileSchema, questionSetSchema]) {
      const strict = toStrictSchema(toResponseSchema(schema));
      for (const object of objects(strict)) {
        expect(object.additionalProperties).toBe(false);
        expect(object.required).toEqual(Object.keys(object.properties as object));
      }
      expect(JSON.stringify(strict)).not.toMatch(/"(minLength|maxLength|minItems|maxItems)":/);
    }
  });

  it("uses strict JSON schema output for text", () => {
    const body = groqRequestBody(request, models);
    expect(body.model).toBe(models.text);
    expect(body.response_format).toMatchObject({
      type: "json_schema",
      json_schema: { strict: true },
    });
    expect(body).toMatchObject({ reasoning_effort: "low", include_reasoning: false });
  });

  it("uses the vision model and JSON mode for page images", () => {
    const body = groqRequestBody(
      { ...request, input: { text: "pages", pngImages: [new Uint8Array([1, 2, 3])] } },
      models,
    );
    expect(body.model).toBe(models.vision);
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.messages[0].content).toContain("JSON Schema");
    expect(body.messages[1].content).toContainEqual({
      type: "image_url",
      image_url: { url: "data:image/png;base64,AQID" },
    });
    expect(body).toMatchObject({ reasoning_effort: "none" });
  });

  it("extracts the page picture from a scanned PDF", async () => {
    const images = await scannedPageImages(generateScannedResumeFixture());
    expect(images).toHaveLength(1);
    expect([...images[0].slice(1, 4)]).toEqual([0x50, 0x4e, 0x47]); // "PNG"
  });
});

describe("retry-after", () => {
  it("waits as long as the provider asks", async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const operation = vi
      .fn()
      .mockRejectedValueOnce(new GroqError("429", 429, 9_000))
      .mockResolvedValue("ok");
    await expect(withRetry(operation, { sleep })).resolves.toBe("ok");
    expect(sleep).toHaveBeenCalledWith(9_000);
  });

  it("gives up at once on a very long wait", async () => {
    const operation = vi.fn().mockRejectedValue(new GroqError("429", 429, 3_600_000));
    await expect(withRetry(operation, { sleep: vi.fn() })).rejects.toThrow("429");
    expect(operation).toHaveBeenCalledTimes(1);
  });
});

describe("provider setting", () => {
  const base = {
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "a",
    SUPABASE_SERVICE_ROLE_KEY: "b",
    DATABASE_URL: "c",
    DIRECT_URL: "d",
    GEMINI_API_KEY: "e",
    GEMINI_MODEL: "f",
    GMAIL_USER: "sender@example.com",
    GMAIL_APP_PASSWORD: "g",
  };

  it("defaults to Gemini without a Groq key", () => {
    expect(parseEnv(serverSchema, base).LLM_PROVIDER).toBe("gemini");
  });

  it("requires a Groq key only for Groq", () => {
    expect(() => parseEnv(serverSchema, { ...base, LLM_PROVIDER: "groq" })).toThrow(/GROQ_API_KEY/);
    expect(
      parseEnv(serverSchema, { ...base, LLM_PROVIDER: "groq", GROQ_API_KEY: "h" }).GROQ_MODEL,
    ).toBe("openai/gpt-oss-120b");
  });

  it("rejects an unknown provider", () => {
    expect(() => parseEnv(serverSchema, { ...base, LLM_PROVIDER: "openai" })).toThrow(
      /LLM_PROVIDER/,
    );
  });
});
