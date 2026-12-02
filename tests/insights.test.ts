import { describe, expect, it } from "vitest";
import {
  buildInsights,
  describeHours,
  median,
  weekStart,
  type InsightApplication,
  type StatusEvent,
} from "@/lib/insights";

const NOW = new Date("2026-12-02T12:00:00Z"); // a Wednesday
const hoursAfter = (date: Date, hours: number) => new Date(date.getTime() + hours * 3_600_000);

function app(id: string, patch: Partial<InsightApplication> = {}): InsightApplication {
  return {
    id,
    jobId: "job-1",
    createdAt: new Date("2026-12-01T00:00:00Z"),
    status: "SUBMITTED",
    processingStatus: "READY",
    overallScore: 60,
    missingSkills: [],
    ...patch,
  };
}
const event = (applicationId: string, status: StatusEvent["status"], at: Date): StatusEvent => ({
  applicationId,
  status,
  at,
});

describe("helpers", () => {
  it("takes the median of odd and even lists", () => {
    expect(median([])).toBeNull();
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it("starts weeks on Monday, at midnight UTC", () => {
    expect(weekStart(NOW).toISOString()).toBe("2026-11-30T00:00:00.000Z");
    expect(weekStart(new Date("2026-12-06T23:59:00Z")).toISOString()).toBe(
      "2026-11-30T00:00:00.000Z",
    );
    expect(weekStart(new Date("2026-12-07T00:00:00Z")).toISOString()).toBe(
      "2026-12-07T00:00:00.000Z",
    );
  });

  it("describes durations in words", () => {
    expect(describeHours(null)).toBe("-");
    expect(describeHours(0.2)).toBe("under an hour");
    expect(describeHours(1)).toBe("1 hour");
    expect(describeHours(30)).toBe("30 hours");
    expect(describeHours(72)).toBe("3 days");
  });
});

describe("funnel", () => {
  const created = new Date("2026-11-20T00:00:00Z");
  const applications = [
    app("a", { createdAt: created, status: "OFFERED" }),
    app("b", { createdAt: created, status: "INTERVIEWING" }),
    app("c", { createdAt: created, status: "REJECTED" }),
    app("d", { createdAt: created, status: "SUBMITTED" }),
  ];
  const events = [
    event("a", "SHORTLISTED", hoursAfter(created, 5)),
    event("a", "INTERVIEWING", hoursAfter(created, 30)),
    event("a", "OFFERED", hoursAfter(created, 24 * 6)),
    event("b", "SHORTLISTED", hoursAfter(created, 10)),
    event("b", "INTERVIEWING", hoursAfter(created, 50)),
    event("c", "SHORTLISTED", hoursAfter(created, 2)),
    event("c", "REJECTED", hoursAfter(created, 20)),
  ];
  const result = buildInsights(applications, events, NOW);

  it("counts how many ever reached each stage, not only where they are now", () => {
    expect(result.funnel.map((step) => step.count)).toEqual([4, 3, 2, 1]);
    expect(result.funnel[1]?.share).toBe(0.75);
    expect(result.rejected).toBe(1);
  });

  it("measures the first decision and the time to an offer", () => {
    // Hours to the first decision: 5, 10 and 2.
    expect(result.firstDecision).toEqual({ median: 5, count: 3 });
    expect(result.timeToOffer).toEqual({ median: 6, count: 1 });
  });

  it("does not count a withdrawal as a decision", () => {
    const withdrawn = buildInsights(
      [app("w", { status: "WITHDRAWN" })],
      [event("w", "WITHDRAWN", new Date("2026-12-01T05:00:00Z"))],
      NOW,
    );
    expect(withdrawn.firstDecision.count).toBe(0);
    expect(withdrawn.withdrawn).toBe(1);
  });
});

describe("other figures", () => {
  it("buckets applications into the last eight weeks", () => {
    const result = buildInsights(
      [
        app("1", { createdAt: new Date("2026-12-01T10:00:00Z") }),
        app("2", { createdAt: new Date("2026-12-02T10:00:00Z") }),
        app("3", { createdAt: new Date("2026-11-25T10:00:00Z") }),
        app("old", { createdAt: new Date("2026-01-01T10:00:00Z") }),
      ],
      [],
      NOW,
    );
    expect(result.weekly).toHaveLength(8);
    expect(result.weekly.at(-1)?.count).toBe(2);
    expect(result.weekly.at(-2)?.count).toBe(1);
    expect(result.weekly.reduce((sum, week) => sum + week.count, 0)).toBe(3);
  });

  it("groups scores in the same bands as the score badge", () => {
    const result = buildInsights(
      [
        app("1", { overallScore: 80 }),
        app("2", { overallScore: 75 }),
        app("3", { overallScore: 74.9 }),
        app("4", { overallScore: 50 }),
        app("5", { overallScore: 49 }),
        app("6", { overallScore: null }),
      ],
      [],
      NOW,
    );
    expect(result.scoreBands.map((band) => band.count)).toEqual([2, 2, 1]);
  });

  it("ranks the skills most often missing, among analysed resumes only", () => {
    const result = buildInsights(
      [
        app("1", { missingSkills: ["Docker", "Go"] }),
        app("2", { missingSkills: ["Docker"] }),
        app("3", { missingSkills: ["Docker", "Go"], processingStatus: "FAILED" }),
      ],
      [],
      NOW,
    );
    expect(result.missingSkills).toEqual([
      { skill: "Docker", count: 2, share: 1 },
      { skill: "Go", count: 1, share: 0.5 },
    ]);
  });

  it("summarises each job", () => {
    const result = buildInsights(
      [
        app("1", { jobId: "j1" }),
        app("2", { jobId: "j1", status: "SHORTLISTED" }),
        app("3", { jobId: "j2", processingStatus: "PENDING" }),
      ],
      [event("2", "SHORTLISTED", new Date("2026-12-01T06:00:00Z"))],
      NOW,
    );
    expect(result.jobs).toEqual([
      { jobId: "j1", applicants: 2, awaitingReview: 1, shortlisted: 1, medianHoursToDecision: 6 },
      {
        jobId: "j2",
        applicants: 1,
        awaitingReview: 0,
        shortlisted: 0,
        medianHoursToDecision: null,
      },
    ]);
  });

  it("copes with no applications at all", () => {
    const result = buildInsights([], [], NOW);
    expect(result.total).toBe(0);
    expect(result.funnel.every((step) => step.share === 0)).toBe(true);
    expect(result.firstDecision.median).toBeNull();
  });
});
