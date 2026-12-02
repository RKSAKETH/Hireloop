import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { ArrowRight, ChartColumn, Inbox, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { LocalTime } from "@/components/shared/local-time";
import { ScoreReceipt } from "@/components/shared/score-receipt";
import {
  ApplicationStatusBadge,
  ProcessingBadge,
  ScoreBadge,
} from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { displayName } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { listConversations } from "@/lib/conversations";
import { APPLICATION_STATUS_LABELS, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Dashboard" };

const RECENT_LIMIT = 8;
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

export default async function ManagerDashboard() {
  const { user, profile } = await requireRole("MANAGER");
  const blind = await isBlindReview();
  const mine = { job: { managerId: user.id } };
  const waitingForReview = {
    ...mine,
    status: "SUBMITTED" as const,
    processingStatus: "READY" as const,
  };

  const [openJobs, byStatus, average, queue, queueTotal, failed, recent, conversations, upcoming] =
    await Promise.all([
      prisma.job.count({ where: { managerId: user.id, status: "OPEN" } }),
      prisma.application.groupBy({ by: ["status"], where: mine, _count: { _all: true } }),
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
      prisma.application.findMany({
        where: mine,
        orderBy: { createdAt: "desc" },
        take: RECENT_LIMIT,
        select: {
          id: true,
          status: true,
          processingStatus: true,
          overallScore: true,
          createdAt: true,
          candidate: { select: { fullName: true } },
          job: { select: { title: true } },
        },
      }),
      listConversations(user.id, "MANAGER", blind),
      prisma.interviewBooking.findMany({
        where: {
          status: "BOOKED",
          startsAt: { gte: new Date() },
          application: { job: { managerId: user.id } },
        },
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

  const count = new Map(byStatus.map((row) => [row.status, row._count._all]));
  const total = byStatus.reduce((sum, row) => sum + row._count._all, 0);
  const active = total - (count.get("WITHDRAWN") ?? 0);
  const largest = Math.max(1, ...byStatus.map((row) => row._count._all));
  const averageScore = average._avg.overallScore;
  const unread = conversations.filter((conversation) => conversation.unread > 0);

  const stats = [
    { label: "Open jobs", value: openJobs },
    { label: "Total applicants", value: active },
    { label: "Shortlisted", value: count.get("SHORTLISTED") ?? 0 },
    { label: "Average score", value: averageScore === null ? "-" : Math.round(averageScore) },
  ];

  return (
    <>
      <RealtimeRefresh table="applications" />
      <FreshOnReturn />
      <PageHeader
        title="Dashboard"
        description={`Hiring at ${profile.companyName ?? "your company"}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/manager/insights">
                <ChartColumn /> Insights
              </Link>
            </Button>
            <Button asChild>
              <Link href="/manager/jobs/new">
                <Plus /> New job
              </Link>
            </Button>
          </>
        }
      />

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
                <Link href="/manager/jobs" className="underline underline-offset-4">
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
                          <span className="text-muted-foreground font-normal">
                            {" "}
                            · {application.job.title}
                          </span>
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

          <Section id="recent" title="Recent applications">
            {recent.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Nothing yet"
                description="New applications show up here live, without refreshing."
              />
            ) : (
              <ul aria-live="polite" className="border-foreground bg-card divide-y border-y">
                {recent.map((application) => (
                  <li key={application.id}>
                    <Link
                      href={`/manager/applications/${application.id}`}
                      className="hover:bg-muted/60 flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {displayName(blind, application, application.candidate.fullName)}
                        </span>
                        <span className="text-muted-foreground block truncate text-sm">
                          {application.job.title} · {formatDate(application.createdAt)}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        {application.processingStatus === "READY" ? (
                          <ScoreBadge score={application.overallScore} />
                        ) : (
                          <ProcessingBadge status={application.processingStatus} />
                        )}
                        <ApplicationStatusBadge status={application.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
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
                        <span className="text-muted-foreground font-normal">
                          {" "}
                          · {booking.application.job.title}
                        </span>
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

          <Section id="unread" title="Unread messages">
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
                        {conversation.preview}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section id="pipeline" title="Pipeline">
            <ul className="border-foreground space-y-3 border-t pt-4">
              {Object.entries(APPLICATION_STATUS_LABELS).map(([status, label]) => {
                const value = count.get(status as keyof typeof APPLICATION_STATUS_LABELS) ?? 0;
                return (
                  <li key={status} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-2">
                    <span className="text-sm">{label}</span>
                    <span className="bg-muted h-3 overflow-hidden" aria-hidden>
                      <span
                        className="bg-foreground block h-full"
                        style={{ width: `${(value / largest) * 100}%` }}
                      />
                    </span>
                    <span className="text-right font-mono text-sm tabular-nums">{value}</span>
                  </li>
                );
              })}
            </ul>
          </Section>
        </div>
      </div>
    </>
  );
}
