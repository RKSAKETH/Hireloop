import { describe, expect, it } from "vitest";
import { callbackPath, withNext } from "@/lib/auth-links";
import { friendlyAuthError, isExistingAccount } from "@/lib/auth-errors";

describe("friendlyAuthError", () => {
  it("explains the common problems in plain words", () => {
    expect(friendlyAuthError({ code: "invalid_credentials" })).toMatch(/do not match/);
    expect(friendlyAuthError({ code: "email_not_confirmed" })).toMatch(/Confirm your email/);
    expect(friendlyAuthError({ code: "over_email_send_rate_limit" })).toMatch(/Google/);
  });

  it("never shows the service's own wording for something it does not know", () => {
    const text = friendlyAuthError({ code: "weird", message: "SMTP exploded at 10.0.0.1" });
    expect(text).not.toMatch(/SMTP/);
  });
});

describe("isExistingAccount", () => {
  it("spots the hidden answer for an address that already has an account", () => {
    expect(isExistingAccount({ identities: [] })).toBe(true);
  });

  it("is false for a new account or when nothing is known", () => {
    expect(isExistingAccount({ identities: [{}] })).toBe(false);
    expect(isExistingAccount({})).toBe(false);
    expect(isExistingAccount(null)).toBe(false);
  });
});

describe("links", () => {
  it("carries the page to return to", () => {
    expect(callbackPath(null)).toBe("/auth/callback");
    expect(callbackPath("/manager?x=1")).toBe("/auth/callback?next=%2Fmanager%3Fx%3D1");
    expect(withNext("/signup", "/jobs/a")).toBe("/signup?next=%2Fjobs%2Fa");
    expect(withNext("/signup", null)).toBe("/signup");
  });
});
