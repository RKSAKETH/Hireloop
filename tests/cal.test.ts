import { describe, expect, it } from "vitest";
import { parseCalLink, prefilledCalUrl } from "@/lib/cal";

describe("parseCalLink", () => {
  it.each([
    ["https://cal.com/ada", "ada"],
    ["https://cal.com/ada/30min", "ada/30min"],
    ["https://www.cal.com/team/acme/intro-call", "team/acme/intro-call"],
    ["  https://cal.com/ada_l/30.min/  ", "ada_l/30.min"],
  ])("accepts %s", (input, path) => {
    expect(parseCalLink(input)?.path).toBe(path);
  });

  it.each([
    "http://cal.com/ada",
    "https://cal.com",
    "https://cal.com/",
    "https://cal.com.evil.com/ada",
    "https://evilcal.com/ada",
    "https://app.cal.com/ada",
    "https://cal.co/ada",
    "https://cаl.com/ada", // Cyrillic "а"
    "https://cal.com@evil.com/ada",
    "https://user@cal.com/ada",
    "https://cal.com:444/ada",
    "https://cal.com\\@evil.com/ada",
    "https://cal.com/ada?redirect=https://evil.com",
    "https://cal.com/ada#x",
    "https://cal.com/%2e%2e/ada",
    "https://cal.com/../ada",
    "https://cal.com//evil.com",
    "https://cal.com/ada 30",
    "https://cal.com/ada\nhttps://evil.com",
    "javascript:alert(1)",
    "javascript:https://cal.com/ada",
    "data:text/html,hello",
    "//cal.com/ada",
    "cal.com/ada",
    "",
  ])("rejects %s", (input) => {
    expect(parseCalLink(input)).toBeNull();
  });

  it("rejects non-strings and very long links", () => {
    expect(parseCalLink(null)).toBeNull();
    expect(parseCalLink(42)).toBeNull();
    expect(parseCalLink(`https://cal.com/${"a".repeat(300)}`)).toBeNull();
  });

  it("encodes the prefilled attendee", () => {
    const link = parseCalLink("https://cal.com/ada/30min");
    if (!link) throw new Error("expected a valid link");
    const url = new URL(prefilledCalUrl(link, { name: "A & B", email: "a+b@example.com" }));
    expect(url.hostname).toBe("cal.com");
    expect(url.searchParams.get("name")).toBe("A & B");
    expect(url.searchParams.get("email")).toBe("a+b@example.com");
  });
});
