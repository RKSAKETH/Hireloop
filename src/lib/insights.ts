import type { ApplicationStatus } from "@/generated/prisma/enums";

// Figures about one manager's hiring, worked out from records the app already keeps: each
// application, and the status changes saved with every conversation. Small numbers say
// little, so each figure carries the count it is based on.

export type InsightApplication = {
  id: string;
  jobId: string;
  createdAt: Date;
  status: ApplicationStatus;
  processingStatus: "PENDING" | "PROCESSING" | "READY" | "FAILED";
  overallScore: number | null;
  missingSkills: readonly string[];
};

export type StatusEvent = { applicationId: string; status: ApplicationStatus; at: Date };

export type FunnelStep = { label: string; count: number; share: number };

export type JobInsight = {
  jobId: string;
  applicants: number;
  awaitingReview: number;
  shortlisted: number;
  medianHoursToDecision: number | null;
};

export type Insights = {
  total: number;
  funnel: FunnelStep[];
  rejected: number;
  withdrawn: number;
  /** Time from applying to the first decision, in hours. */
  firstDecision: { median: number | null; count: number };
  /** Time from applying to an offer, in days. */
  timeToOffer: { median: number | null; count: number };
  weekly: { weekStart: Date; count: number }[];
  scoreBands: { label: string; count: number }[];
  missingSkills: { skill: string; count: number; share: number }[];
  jobs: JobInsight[];
};

const HOUR = 3_600_000;
const WEEKS = 8;
const TOP_MISSING = 8;

// Moving to these is a decision about the application, made by the manager. Withdrawing
// is the candidate's own act, and "Submitted" is where every application starts.
const DECISIONS: readonly ApplicationStatus[] = [
  "SHORTLISTED",
  "INTERVIEWING",
  "OFFERED",
  "REJECTED",
];

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** Midnight UTC on the Monday of the week the date falls in. */
export function weekStart(date: Date): Date {
  const day = (date.getUTCDay() + 6) % 7; // Monday is 0
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - day));
}

function share(count: number, whole: number): number {
  return whole === 0 ? 0 : count / whole;
}

export function buildInsights(
  applications: readonly InsightApplication[],
  events: readonly StatusEvent[],
  now: Date = new Date(),
): Insights {
  const byApplication = new Map<string, StatusEvent[]>();
  for (const event of events) {
    byApplication.set(event.applicationId, [
      ...(byApplication.get(event.applicationId) ?? []),
      event,
    ]);
  }
  for (const list of byApplication.values()) list.sort((a, b) => a.at.getTime() - b.at.getTime());

  const reached = (application: InsightApplication, status: ApplicationStatus) =>
    application.status === status ||
    (byApplication.get(application.id) ?? []).some((event) => event.status === status);

  const total = applications.length;
  const count = (status: ApplicationStatus) =>
    applications.filter((application) => reached(application, status)).length;
  const funnel: FunnelStep[] = [
    { label: "Applied", count: total },
    { label: "Shortlisted", count: count("SHORTLISTED") },
    { label: "Interviewing", count: count("INTERVIEWING") },
    { label: "Offered", count: count("OFFERED") },
  ].map((step) => ({ ...step, share: share(step.count, total) }));

  const hoursToDecision = new Map<string, number>();
  const daysToOffer: number[] = [];
  for (const application of applications) {
    const history = byApplication.get(application.id) ?? [];
    const decision = history.find((event) => DECISIONS.includes(event.status));
    if (decision) {
      hoursToDecision.set(
        application.id,
        Math.max(0, decision.at.getTime() - application.createdAt.getTime()) / HOUR,
      );
    }
    const offer = history.find((event) => event.status === "OFFERED");
    if (offer) {
      daysToOffer.push(
        Math.max(0, offer.at.getTime() - application.createdAt.getTime()) / (24 * HOUR),
      );
    }
  }

  const thisWeek = weekStart(now).getTime();
  const weekly = Array.from({ length: WEEKS }, (_, index) => {
    const start = new Date(thisWeek - (WEEKS - 1 - index) * 7 * 24 * HOUR);
    const end = start.getTime() + 7 * 24 * HOUR;
    return {
      weekStart: start,
      count: applications.filter(
        (application) =>
          application.createdAt.getTime() >= start.getTime() &&
          application.createdAt.getTime() < end,
      ).length,
    };
  });

  const scored = applications.filter((application) => application.overallScore !== null);
  const band = (low: number, high: number) =>
    scored.filter((application) => {
      const score = application.overallScore!;
      return score >= low && score < high;
    }).length;
  const scoreBands = [
    { label: "Strong, 75 and above", count: band(75, Infinity) },
    { label: "Moderate, 50 to 74", count: band(50, 75) },
    { label: "Low, under 50", count: band(-Infinity, 50) },
  ];

  const missing = new Map<string, number>();
  const analysed = applications.filter((application) => application.processingStatus === "READY");
  for (const application of analysed) {
    for (const skill of application.missingSkills)
      missing.set(skill, (missing.get(skill) ?? 0) + 1);
  }
  const missingSkills = [...missing.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, TOP_MISSING)
    .map(([skill, skillCount]) => ({
      skill,
      count: skillCount,
      share: share(skillCount, analysed.length),
    }));

  const jobIds = [...new Set(applications.map((application) => application.jobId))];
  const jobs = jobIds.map((jobId) => {
    const mine = applications.filter((application) => application.jobId === jobId);
    return {
      jobId,
      applicants: mine.length,
      awaitingReview: mine.filter(
        (application) =>
          application.status === "SUBMITTED" && application.processingStatus === "READY",
      ).length,
      shortlisted: mine.filter((application) => reached(application, "SHORTLISTED")).length,
      medianHoursToDecision: median(
        mine.flatMap((application) => hoursToDecision.get(application.id) ?? []),
      ),
    };
  });

  return {
    total,
    funnel,
    rejected: applications.filter((application) => application.status === "REJECTED").length,
    withdrawn: applications.filter((application) => application.status === "WITHDRAWN").length,
    firstDecision: {
      median: median([...hoursToDecision.values()]),
      count: hoursToDecision.size,
    },
    timeToOffer: { median: median(daysToOffer), count: daysToOffer.length },
    weekly,
    scoreBands,
    missingSkills,
    jobs,
  };
}

/** "3 hours", "2 days": a duration a person can read. */
export function describeHours(hours: number | null): string {
  if (hours === null) return "-";
  if (hours < 1) return "under an hour";
  if (hours < 48) return `${Math.round(hours)} ${Math.round(hours) === 1 ? "hour" : "hours"}`;
  const days = Math.round(hours / 24);
  return `${days} days`;
}
