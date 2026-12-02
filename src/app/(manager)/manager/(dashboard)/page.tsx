import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { ArrowRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FocusJobButton, JobScope } from "@/components/jobs/job-scope";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { PageHeader } from "@/components/shared/page-header";
import { LocalTime } from "@/components/shared/local-time";
import { ScoreReceipt } from "@/components/shared/score-receipt";
import { JobStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { displayName } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { listConversations } from "@/lib/conversations";
import { JOB_STATUS_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { applicationScope } from "@/lib/scope";
import { getJobScope } from "@/lib/scope-server";

export const metadata: Metadata = { title: "Overview" };

const QUEUE_LIMIT = 5;

function Section({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="text-2xl">
          {title}
        </h2>
        {note && <p className="text-muted-foreground text-sm">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** Applicants that still count: everyone except those who withdrew. */
function activeCount(counts: Map<string, number> | undefined): number {
  if (!counts) return 0;
  let total = 0;
  for (const [status, value] of counts) if (status !== "WITHDRAWN") total += value;
  return total;
}

export default async function ManagerOverview() {
  const { user, profile } = await requireRole("MANAGER");
  const [blind, { jobs, selected }] = await Promise.all([isBlindReview(), getJobScope(user.id)]);
  const jobId = selected?.id ?? null;
  const mine = applicationScope(user.id, jobId);
  const waitingForReview = {
    ...mine,
    status: "SUBMITTED" as const,
    processingStatus: "READY" as const,
  };

  const [byJob, average, queue, queueTotal, failed, conversations, upcoming] = await Promise.all([
    prisma.application.groupBy({
      by: ["jobId", "status"],
      where: { job: { managerId: user.id } },
      _count: { _all: true },
    }),
    prisma.application.aggregate({
      where: { ...mine, status: { not: "WITHDRAWN" } },
      _avg: { overallScore: true },
    }),
    prisma.application.findMany({
      where: waitingForReview,
      orderBy: [{ overallScore: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }],
      take: QUEUE_LIMIT,
      select: {
        id: true,
        status: true,
        overallScore: true,
        similarityScore: true,
        skillScore: true,
        experienceScore: true,
        suspiciousContent: true,
        candidate: { select: { fullName: true } },
        job: { select: { title: true } },
      },
    }),
    prisma.application.count({ where: waitingForReview }),
    prisma.application.count({
      where: { ...mine, processingStatus: "FAILED", status: { not: "WITHDRAWN" } },
    }),
    listConversations(user.id, "MANAGER", blind, jobId),
    prisma.interviewBooking.findMany({
      where: { status: "BOOKED", startsAt: { gte: new Date() }, application: mine },
      orderBy: { startsAt: "asc" },
      take: QUEUE_LIMIT,
      select: {
        startsAt: true,
        endsAt: true,
        application: {
          select: {
            id: true,
            status: true,
            candidate: { select: { fullName: true } },
            job: { select: { title: true } },
          },
        },
      },
    }),
  ]);

  // Counts per job, added up for whatever is in view.
  const perJob = new Map<string, Map<string, number>>();
  for (const row of byJob) {
    const counts = perJob.get(row.jobId) ?? new Map<string, number>();
    counts.set(row.status, row._count._all);
    perJob.set(row.jobId, counts);
  }
  const inView = jobId ? [perJob.get(jobId)] : [...perJob.values()];
  const applicants = inView.reduce((total, counts) => total + activeCount(counts), 0);
  const shortlisted = inView.reduce(
    (total, counts) => total + (counts?.get("SHORTLISTED") ?? 0),
    0,
  );
  const averageScore = average._avg.overallScore;
  const unread = conversations.filter((conversation) => conversation.unread > 0);

  const stats = [
    selected
      ? { label: "This job is", value: JOB_STATUS_LABELS[selected.status] }
      : { label: "Open jobs", value: jobs.filter((job) => job.status === "OPEN").length },
    { label: "Applicants", value: applicants },
    { label: "Shortlisted", value: shortlisted },
    { label: "Average score", value: averageScore === null ? "-" : Math.round(averageScore) },
  ];
  const company = profile.companyName ?? "your company";

  return (
    <>
      <RealtimeRefresh table="applications" />
      <FreshOnReturn />
      <PageHeader
        title="Overview"
        description={selected ? `${selected.title} at ${company}` : `Hiring at ${company}`}
        actions={
          <Button asChild>
            <Link href="/manager/jobs/new">
              <Plus /> New job
            </Link>
          </Button>
        }
      />
      <JobScope jobs={jobs} selectedId={jobId} />

      <dl className="border-foreground bg-card mb-10 grid grid-cols-2 border-y lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col-reverse gap-1 border-r p-4 last:border-r-0"
          >
            <dt className="text-muted-foreground text-sm">{stat.label}</dt>
            <dd className="font-serif text-4xl leading-none tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-10">
          <Section
            id="needs-you"
            title="Waiting for you"
            note={queueTotal === 0 ? undefined : `${queueTotal} to review, highest score first`}
          >
            {failed > 0 && (
              <p className="border-destructive text-destructive border border-dashed p-3 text-sm">
                {failed} {failed === 1 ? "resume" : "resumes"} could not be analyzed.{" "}
                <Link
                  href={selected ? `/manager/jobs/${selected.id}` : "/manager/jobs"}
                  className="underline underline-offset-4"
                >
                  Open the job to retry
                </Link>
                .
              </p>
            )}
            {queue.length === 0 ? (
              <p className="border-foreground bg-card border-y p-5 text-sm">
                No new applications are waiting for review.
              </p>
            ) : (
              <ul className="border-foreground bg-card divide-y border-y">
                {queue.map((application) => (
                  <li key={application.id}>
                    <Link
                      href={`/manager/applications/${application.id}`}
                      className="hover:bg-muted/60 grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-4 p-4"
                    >
                      <span className="font-serif text-4xl leading-none tabular-nums">
                        {application.overallScore === null
                          ? "-"
                          : Math.round(application.overallScore)}
                      </span>
                      <span className="min-w-0 space-y-1.5">
                        <span className="block truncate font-medium">
                          {displayName(blind, application, application.candidate.fullName)}
                          {!selected && (
                            <span className="text-muted-foreground font-normal">
                              {" "}
                              · {application.job.title}
                            </span>
                          )}
                        </span>
                        <ScoreReceipt
                          className="h-2 max-w-sm"
                          similarity={application.similarityScore ?? 0}
                          skills={application.skillScore ?? 0}
                          experience={application.experienceScore ?? 0}
                        />
                        {application.suspiciousContent && (
                          <span className="text-destructive block text-xs font-medium">
                            Check the resume: suspicious content
                          </span>
                        )}
                      </span>
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {!selected && jobs.length > 0 && (
            <Section
              id="by-job"
              title="Your posted jobs"
              note={
                jobs.length > 1
                  ? "Pick one to see only its applicants, interviews and messages"
                  : undefined
              }
            >
              <ul className="border-foreground bg-card divide-y border-y">
                {jobs.map((job) => {
                  const counts = perJob.get(job.id);
                  return (
                    <li
                      key={job.id}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4"
                    >
                      <span className="flex min-w-0 flex-1 basis-48 items-center gap-2">
                        <Link
                          href={`/manager/jobs/${job.id}`}
                          className="truncate font-medium underline-offset-4 hover:underline"
                        >
                          {job.title}
                        </Link>
                        <JobStatusBadge status={job.status} />
                      </span>
                      <span className="text-muted-foreground flex items-center gap-4 text-sm tabular-nums">
                        <span>
                          <b className="text-foreground font-semibold">{activeCount(counts)}</b>{" "}
                          applicants
                        </span>
                        <span>
                          <b className="text-foreground font-semibold">
                            {counts?.get("SUBMITTED") ?? 0}
                          </b>{" "}
                          new
                        </span>
                        <span>
                          <b className="text-foreground font-semibold">
                            {counts?.get("SHORTLISTED") ?? 0}
                          </b>{" "}
                          shortlisted
                        </span>
                      </span>
                      {jobs.length > 1 && <FocusJobButton jobId={job.id} title={job.title} />}
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
        </div>

        <div className="min-w-0 space-y-10">
          <Section id="upcoming" title="Upcoming interviews">
            {upcoming.length === 0 ? (
              <p className="text-muted-foreground border-t pt-3 text-sm">
                Interviews appear here when candidates book through Cal.com.
              </p>
            ) : (
              <ul className="border-foreground bg-card divide-y border-y">
                {upcoming.map((booking) => (
                  <li key={`${booking.application.id}-${booking.startsAt.toISOString()}`}>
                    <Link
                      href={`/manager/applications/${booking.application.id}`}
                      className="hover:bg-muted/60 block p-4"
                    >
                      <span className="block truncate font-medium">
                        {displayName(
                          blind,
                          booking.application,
                          booking.application.candidate.fullName,
                        )}
                        {!selected && (
                          <span className="text-muted-foreground font-normal">
                            {" "}
                            · {booking.application.job.title}
                          </span>
                        )}
                      </span>
                      <span className="text-muted-foreground block text-sm">
                        <LocalTime
                          iso={booking.startsAt.toISOString()}
                          end={booking.endsAt.toISOString()}
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section
            id="unread"
            title="Unread messages"
            note={unread.length > QUEUE_LIMIT ? `${unread.length} conversations` : undefined}
          >
            {unread.length === 0 ? (
              <p className="text-muted-foreground border-t pt-3 text-sm">You are up to date.</p>
            ) : (
              <ul className="border-foreground bg-card divide-y border-y">
                {unread.slice(0, QUEUE_LIMIT).map((conversation) => (
                  <li key={conversation.id}>
                    <Link
                      href={`/manager/applications/${conversation.applicationId}#chat`}
                      className="hover:bg-muted/60 block p-4"
                    >
                      <span className="block truncate font-medium">
                        {conversation.title} ({conversation.unread})
                      </span>
                      <span className="text-muted-foreground block truncate text-sm">
                        {selected
                          ? conversation.preview
                          : `${conversation.subtitle}: ${conversation.preview}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
