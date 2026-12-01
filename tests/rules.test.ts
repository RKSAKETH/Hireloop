import { describe, expect, it } from "vitest";
import { databaseConfig } from "@/lib/database-config";
import { parseEnv } from "@/lib/env";
import {
  canReprocess,
  MAX_PROCESSING_ATTEMPTS,
  regenerationsUsed,
  STALE_PROCESSING_MS,
} from "@/lib/limits";
import { fromRealtimeRow, mergeMessages, type ChatMessage, liveStatus } from "@/lib/messages";
import { jobSlug, slugify } from "@/lib/slug";
import { canChangeStatus } from "@/lib/status";
import { jobInputSchema, jobSearchSchema } from "@/lib/validation/job";
import { z } from "zod";

describe("status changes", () => {
  it("lets a manager move between review statuses", () => {
    expect(canChangeStatus("MANAGER", "SUBMITTED", "SHORTLISTED")).toBe(true);
    expect(canChangeStatus("MANAGER", "REJECTED", "SHORTLISTED")).toBe(true);
  });

  it("never lets a manager withdraw, or anyone revive a withdrawn application", () => {
    expect(canChangeStatus("MANAGER", "SUBMITTED", "WITHDRAWN")).toBe(false);
    expect(canChangeStatus("MANAGER", "WITHDRAWN", "SUBMITTED")).toBe(false);
  });

  it("limits candidates to withdrawing", () => {
    expect(canChangeStatus("CANDIDATE", "INTERVIEWING", "WITHDRAWN")).toBe(true);
    expect(canChangeStatus("CANDIDATE", "SUBMITTED", "OFFERED")).toBe(false);
    expect(canChangeStatus("CANDIDATE", "REJECTED", "WITHDRAWN")).toBe(false);
  });
});

describe("reprocessing", () => {
  const now = new Date("2026-01-01T12:00:00Z");
  const old = new Date(now.getTime() - STALE_PROCESSING_MS - 1);

  it("allows failed and stuck applications", () => {
    const base = { processingAttempts: 1, updatedAt: now };
    expect(canReprocess({ ...base, processingStatus: "FAILED" }, now)).toBe(true);
    expect(canReprocess({ ...base, processingStatus: "PROCESSING" }, now)).toBe(false);
    expect(canReprocess({ ...base, processingStatus: "PROCESSING", updatedAt: old }, now)).toBe(
      true,
    );
    expect(canReprocess({ ...base, processingStatus: "PENDING", updatedAt: old }, now)).toBe(true);
    expect(canReprocess({ ...base, processingStatus: "READY", updatedAt: old }, now)).toBe(false);
  });

  it("stops after five retries", () => {
    expect(MAX_PROCESSING_ATTEMPTS).toBe(6);
    expect(
      canReprocess({ processingStatus: "FAILED", processingAttempts: 6, updatedAt: old }, now),
    ).toBe(false);
  });

  it("does not count the first question set as a regeneration", () => {
    expect(regenerationsUsed(0, false)).toBe(0);
    expect(regenerationsUsed(1, false)).toBe(0);
    expect(regenerationsUsed(4, false)).toBe(3);
    expect(regenerationsUsed(3, true)).toBe(3);
  });
});

describe("chat messages", () => {
  const message = (id: string, createdAt: string, extra: Partial<ChatMessage> = {}) => ({
    id,
    createdAt,
    senderId: "u",
    type: "TEXT" as const,
    body: id,
    meta: null,
    ...extra,
  });

  it("de-duplicates by id and sorts by time", () => {
    const merged = mergeMessages(
      [message("b", "2026-01-01T10:01:00.000Z")],
      [message("a", "2026-01-01T10:00:00.000Z"), message("b", "2026-01-01T10:01:00.000Z")],
    );
    expect(merged.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("prefers the confirmed copy over the optimistic one in either order", () => {
    const confirmed = message("a", "2026-01-01T10:00:00.000Z");
    const pending = message("a", "2026-01-01T10:00:00.000Z", { delivery: "sending" });
    expect(mergeMessages([pending], [confirmed])[0]?.delivery).toBeUndefined();
    expect(mergeMessages([confirmed], [pending])[0]?.delivery).toBeUndefined();
  });

  it("reads Realtime rows and ignores malformed ones", () => {
    const row = {
      id: "m1",
      conversation_id: "c1",
      sender_id: null,
      type: "SYSTEM",
      body: "Status changed",
      meta: { actorId: "u" },
      created_at: "2026-01-01T10:00:00.123+00:00",
    };
    expect(fromRealtimeRow(row)).toMatchObject({
      id: "m1",
      senderId: null,
      createdAt: "2026-01-01T10:00:00.123Z",
    });
    expect(fromRealtimeRow({ ...row, type: "OTHER" })).toBeNull();
    expect(fromRealtimeRow({ ...row, created_at: "nonsense" })).toBeNull();
    expect(fromRealtimeRow(null)).toBeNull();
  });
});

describe("job input", () => {
  const input = {
    title: "Engineer",
    description: "A description that is comfortably long enough to pass.",
    workMode: "REMOTE",
    employmentType: "FULL_TIME",
    requiredSkills: "React, react.js,\nNode",
    minExperienceYears: "3",
  };

  it("splits and de-duplicates skills", () => {
    const parsed = jobInputSchema.parse(input);
    expect(parsed.requiredSkills).toEqual(["React", "Node"]);
    expect(parsed.niceToHaveSkills).toEqual([]);
    expect(parsed.minExperienceYears).toBe(3);
    expect(parsed.location).toBeNull();
  });

  it("ignores unknown fields such as the owner", () => {
    const parsed = jobInputSchema.parse({ ...input, managerId: "someone", status: "OPEN" });
    expect(parsed).not.toHaveProperty("managerId");
    expect(parsed).not.toHaveProperty("status");
  });

  it("falls back on bad search parameters", () => {
    expect(jobSearchSchema.parse({ q: "x", mode: "MOON", page: "-4" })).toEqual({
      q: "x",
      mode: undefined,
      page: 1,
    });
  });

  it("creates url-safe slugs", () => {
    expect(slugify("Senior Développeur (C++) / Remote!")).toBe("senior-developpeur-c-remote");
    expect(jobSlug("***")).toMatch(/^job-[0-9a-f]{6}$/);
  });
});

describe("configuration", () => {
  const schema = z.object({ SECRET: z.string().min(10), OPTIONAL: z.string().optional() });

  it("names the bad variable without printing its value", () => {
    expect(() => parseEnv(schema, { SECRET: "hunter2" })).toThrow(/SECRET/);
    expect(() => parseEnv(schema, { SECRET: "hunter2" })).not.toThrow(/hunter2/);
  });

  it("treats empty variables as unset", () => {
    expect(parseEnv(schema, { SECRET: "long-enough-value", OPTIONAL: "" })).toEqual({
      SECRET: "long-enough-value",
    });
  });

  it("encrypts remote database connections", () => {
    const remote = databaseConfig("postgresql://u:p@db.example.com:6543/postgres?pgbouncer=true");
    expect(remote.ssl).toBeDefined();
    expect(databaseConfig("postgresql://u:p@localhost:5432/postgres").ssl).toBeUndefined();
    expect(
      databaseConfig("postgresql://u:p@db.example.com/x?sslmode=verify-full").ssl,
    ).toBeUndefined();
  });
});

describe("live application status", () => {
  const announce = (createdAt: string, status: "SHORTLISTED" | "INTERVIEWING") => ({
    id: createdAt,
    createdAt,
    senderId: null,
    type: "SYSTEM" as const,
    body: status,
    meta: { status },
  });
  const server = { status: "SHORTLISTED" as const, changedAt: "2026-01-01T10:00:00.000Z" };

  it("follows an announcement newer than the page", () => {
    expect(liveStatus(server, [announce("2026-01-01T11:00:00.000Z", "INTERVIEWING")])).toBe(
      "INTERVIEWING",
    );
  });

  it("keeps the server value over older announcements", () => {
    expect(liveStatus(server, [announce("2026-01-01T09:00:00.000Z", "INTERVIEWING")])).toBe(
      "SHORTLISTED",
    );
  });

  it("reads the status from a Realtime row and ignores unknown values", () => {
    const row = {
      id: "m",
      sender_id: null,
      type: "SYSTEM",
      body: "b",
      created_at: "2026-01-01T11:00:00+00:00",
    };
    expect(fromRealtimeRow({ ...row, meta: { status: "OFFERED" } })?.meta?.status).toBe("OFFERED");
    expect(fromRealtimeRow({ ...row, meta: { status: "HIRED" } })?.meta?.status).toBeUndefined();
  });
});

describe("skill text that names nothing", () => {
  const input = {
    title: "Engineer",
    description: "A description that is comfortably long enough to pass.",
    workMode: "REMOTE",
    employmentType: "FULL_TIME",
  };

  it("is refused instead of becoming an empty list", () => {
    expect(jobInputSchema.safeParse({ ...input, requiredSkills: "!!! ???" }).success).toBe(false);
    expect(jobInputSchema.safeParse({ ...input, requiredSkills: "" }).success).toBe(true);
  });
});
