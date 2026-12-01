import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { geminiJson } from "@/lib/ai/gemini";
import { generateStructured } from "@/lib/ai/generate";

vi.mock("@/lib/ai/gemini", () => ({ geminiJson: vi.fn() }));
vi.mock("@/lib/env", () => ({ serverEnv: () => ({ LLM_PROVIDER: "gemini" }) }));
vi.mock("@/lib/log", () => ({ logError: vi.fn() }));

const request = {
  system: "s",
  input: { text: "t" },
  schema: z.object({ answer: z.string() }),
  timeoutMs: 1_000,
};
const model = vi.mocked(geminiJson);

afterEach(() => model.mockReset());

describe("generateStructured", () => {
  it("asks once more after an answer that does not match", async () => {
    model.mockResolvedValueOnce('{"wrong":1}').mockResolvedValueOnce('{"answer":"ok"}');
    await expect(generateStructured(request)).resolves.toEqual({ answer: "ok" });
    expect(model).toHaveBeenCalledTimes(2);
  });

  it("gives up after the second bad answer and names the field, not the content", async () => {
    model.mockResolvedValue('{"answer":12345}');
    await expect(generateStructured(request)).rejects.toThrow(/answer invalid_type\)$/);
    expect(model).toHaveBeenCalledTimes(2);
  });

  it("does not retry when the deadline is close", async () => {
    model.mockResolvedValue("not json");
    await expect(generateStructured({ ...request, deadline: Date.now() + 2_000 })).rejects.toThrow(
      "valid JSON",
    );
    expect(model).toHaveBeenCalledTimes(1);
  });

  it("does not retry provider errors", async () => {
    model.mockRejectedValue(new Error("network"));
    await expect(generateStructured(request)).rejects.toThrow("network");
    expect(model).toHaveBeenCalledTimes(1);
  });
});
