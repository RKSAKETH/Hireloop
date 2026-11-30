import { describe, expect, it } from "vitest";
import {
  assertValidResume,
  hasPdfMagicBytes,
  MAX_RESUME_BYTES,
  resumeStoragePath,
} from "@/lib/storage";
import { displayFileName } from "@/lib/validation/application";

const bytes = (text: string) => new TextEncoder().encode(text);
const pdf = bytes("%PDF-1.7\n...");

describe("hasPdfMagicBytes", () => {
  it("accepts a PDF header", () => {
    expect(hasPdfMagicBytes(pdf)).toBe(true);
  });

  it.each(["", "%PDF", " %PDF-1.7", "PK\u0003\u0004", "<html>%PDF-", "%pdf-1.7"])(
    "rejects %j",
    (content) => {
      expect(hasPdfMagicBytes(bytes(content))).toBe(false);
    },
  );
});

describe("assertValidResume", () => {
  const file = { type: "application/pdf", size: pdf.length };

  it("accepts a small PDF", () => {
    expect(() => assertValidResume(file, pdf)).not.toThrow();
  });

  it("rejects a renamed non-PDF even with the right content type", () => {
    expect(() => assertValidResume(file, bytes("MZ not a pdf"))).toThrow("Only PDF");
  });

  it("rejects a PDF sent with another content type", () => {
    expect(() => assertValidResume({ ...file, type: "text/html" }, pdf)).toThrow("Only PDF");
  });

  it("rejects anything over 4 MB, whatever the declared size", () => {
    const large = new Uint8Array(MAX_RESUME_BYTES + 1);
    large.set(pdf);
    expect(() => assertValidResume(file, large)).toThrow("4 MB");
    expect(() => assertValidResume({ ...file, size: MAX_RESUME_BYTES + 1 }, pdf)).toThrow("4 MB");
  });

  it("accepts exactly 4 MB", () => {
    const exact = new Uint8Array(MAX_RESUME_BYTES);
    exact.set(pdf);
    expect(() => assertValidResume({ ...file, size: MAX_RESUME_BYTES }, exact)).not.toThrow();
  });
});

describe("file naming", () => {
  it("builds the storage path from ids only", () => {
    expect(resumeStoragePath("candidate-id", "application-id")).toBe(
      "candidate-id/application-id.pdf",
    );
  });

  it("cleans the display name", () => {
    expect(displayFileName("my\u0000 resume\n.pdf")).toBe("my resume.pdf");
    expect(displayFileName("   ")).toBe("resume.pdf");
    expect(displayFileName("a".repeat(400))).toHaveLength(150);
  });
});
