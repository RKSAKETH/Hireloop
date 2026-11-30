import { describe, expect, it } from "vitest";
import { escapeHtml, newApplicantEmail, statusChangeEmail } from "@/lib/email-templates";
import { isSameOrigin } from "@/lib/origin";
import { destinationFor } from "@/lib/roles";
import { safeNextPath } from "@/lib/safe-redirect";
import { onboardingSchema, candidateProfileSchema } from "@/lib/validation/profile";

describe("safeNextPath", () => {
  it.each(["/", "/jobs/engineer-1?x=1#apply", "/manager"])("allows %s", (path) => {
    expect(safeNextPath(path)).toBe(path);
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "\\/evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "javascript:alert(1)",
    "jobs",
    "",
    undefined,
    ["/a"],
  ])("rejects %j", (path) => {
    expect(safeNextPath(path)).toBeNull();
  });
});

describe("destinationFor", () => {
  it("never sends a user into the other role's area", () => {
    expect(destinationFor("CANDIDATE", "/manager/jobs/new")).toBe("/candidate/applications");
    expect(destinationFor("MANAGER", "/candidate/profile?x=1")).toBe("/manager");
    expect(destinationFor("CANDIDATE", "/jobs/abc")).toBe("/jobs/abc");
    expect(destinationFor("MANAGER", null)).toBe("/manager");
    expect(destinationFor("MANAGER", "/login?next=/x")).toBe("/manager");
  });
});

describe("isSameOrigin", () => {
  const request = (headers: Record<string, string>) =>
    new Request("http://internal/api", { method: "POST", headers });

  it("accepts the site's own origin, including behind a proxy", () => {
    expect(isSameOrigin(request({ origin: "https://app.test", host: "app.test" }))).toBe(true);
    expect(
      isSameOrigin(
        request({ origin: "https://app.test", host: "internal", "x-forwarded-host": "app.test" }),
      ),
    ).toBe(true);
  });

  it("refuses other, opaque or missing origins", () => {
    expect(isSameOrigin(request({ origin: "https://evil.test", host: "app.test" }))).toBe(false);
    expect(isSameOrigin(request({ origin: "null", host: "app.test" }))).toBe(false);
    expect(isSameOrigin(request({ host: "app.test" }))).toBe(false);
  });
});

describe("emails", () => {
  it("escapes user content", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
    const email = newApplicantEmail({
      jobTitle: "<script>alert(1)</script>",
      url: "https://app.test/x",
    });
    expect(email.html).not.toContain("<script>");
  });

  it("cannot be used to inject headers through the subject", () => {
    const email = statusChangeEmail({
      jobTitle: "Role\r\nBcc: victim@example.com",
      url: "https://app.test/x",
    });
    expect(email.subject).not.toMatch(/[\r\n]/);
  });

  it("only asks the reader to log in", () => {
    const email = statusChangeEmail({ jobTitle: "Engineer", url: "https://app.test/x" });
    expect(email.text).toContain("Log in to view");
    expect(email.text.toLowerCase()).not.toMatch(/score|rejected|shortlisted/);
  });
});

describe("profile input", () => {
  it("cannot change role or email through an update", () => {
    const parsed = candidateProfileSchema.parse({
      fullName: "Ada Lovelace",
      headline: "Engineer",
      role: "MANAGER",
      email: "other@example.com",
    });
    expect(parsed).not.toHaveProperty("role");
    expect(parsed).not.toHaveProperty("email");
  });

  it("validates role-specific fields", () => {
    const manager = { role: "MANAGER", fullName: "Sam Lee", companyName: "Acme", jobTitle: "CTO" };
    expect(onboardingSchema.safeParse(manager).success).toBe(true);
    expect(onboardingSchema.safeParse({ ...manager, calLink: "https://evil.com/x" }).success).toBe(
      false,
    );
    expect(onboardingSchema.safeParse({ ...manager, role: "ADMIN" }).success).toBe(false);
  });

  it("rejects lookalike profile links", () => {
    const base = { fullName: "Ada Lovelace", headline: "Engineer" };
    for (const githubUrl of [
      "javascript:alert(1)",
      "https://github.com.evil.com/a",
      "http://github.com/a",
    ]) {
      expect(candidateProfileSchema.safeParse({ ...base, githubUrl }).success).toBe(false);
    }
    expect(
      candidateProfileSchema.parse({ ...base, githubUrl: "https://github.com/ada", phone: "" }),
    ).toMatchObject({ githubUrl: "https://github.com/ada", phone: null });
  });
});
