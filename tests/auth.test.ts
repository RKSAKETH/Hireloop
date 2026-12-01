import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser, isSessionLive, requireRoleForWrite } from "@/lib/auth";

const auth = { getClaims: vi.fn(), getUser: vi.fn(), signOut: vi.fn() };
const findUnique = vi.fn();

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth }) }));
vi.mock("@/lib/prisma", () => ({ prisma: { profile: { findUnique: () => findUnique() } } }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

const claims = {
  sub: "10000000-0000-4000-8000-000000000001",
  email: "manager@example.com",
  user_metadata: { full_name: "Mira", avatar_url: "http://insecure.example/a.png" },
};

beforeEach(() => {
  vi.resetAllMocks();
  auth.getClaims.mockResolvedValue({ data: { claims } });
  auth.getUser.mockResolvedValue({ data: { user: { id: claims.sub } }, error: null });
  findUnique.mockResolvedValue({ id: claims.sub, role: "MANAGER" });
});

describe("reading pages", () => {
  it("trusts verified claims without asking the Auth server", async () => {
    await expect(getCurrentUser()).resolves.toMatchObject({
      id: claims.sub,
      email: claims.email,
      suggestedName: "Mira",
      avatarUrl: null,
    });
    expect(auth.getUser).not.toHaveBeenCalled();
  });

  it.each([
    ["no session", null],
    ["a token without a user", { claims: { sub: "not-a-user" } }],
    ["an anonymous user", { claims: { ...claims, is_anonymous: true } }],
  ])("treats %s as signed out", async (_name, data) => {
    auth.getClaims.mockResolvedValue({ data });
    await expect(getCurrentUser()).resolves.toBeNull();
  });
});

describe("changing data", () => {
  it("asks the Auth server as well", async () => {
    await expect(requireRoleForWrite("MANAGER")).resolves.toMatchObject({
      user: { id: claims.sub },
    });
    expect(auth.getUser).toHaveBeenCalled();
  });

  it("signs out and redirects when the session was revoked", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null }, error: new Error("revoked") });
    await expect(requireRoleForWrite("MANAGER")).rejects.toThrow("redirect:/login");
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the session when the Auth server cannot be reached", async () => {
    const offline = Object.assign(new Error("fetch failed"), {
      __isAuthError: true,
      name: "AuthRetryableFetchError",
      status: 0,
    });
    auth.getUser.mockResolvedValue({ data: { user: null }, error: offline });
    await expect(isSessionLive()).rejects.toThrow("could not verify your sign-in");
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
