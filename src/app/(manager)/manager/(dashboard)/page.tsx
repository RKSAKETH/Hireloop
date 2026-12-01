import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { BriefcaseBusiness, Gauge, Inbox, Plus, Star, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import {
  ApplicationStatusBadge,
  ProcessingBadge,
  ScoreBadge,
} from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { APPLICATION_STATUS_LABELS, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Dashboard" };

const RECENT_LIMIT = 10;

export default async function ManagerDashboard() {
  const { user, profile } = await requireRole("MANAGER");
  const mine = { job: { managerId: user.id } };

  const [openJobs, byStatus, average, recent] = await Promise.all([
    prisma.job.count({ where: { managerId: user.id, status: "OPEN" } }),
    prisma.application.groupBy({ by: ["status"], where: mine, _count: { _all: true } }),
    prisma.application.aggregate({
      where: { ...mine, status: { not: "WITHDRAWN" } },
      _avg: { overallScore: true },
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
  ]);

  const count = new Map(byStatus.map((row) => [row.status, row._count._all]));
  const total = byStatus.reduce((sum, row) => sum + row._count._all, 0);
  const active = total - (count.get("WITHDRAWN") ?? 0);
  const largest = Math.max(1, ...byStatus.map((row) => row._count._all));
  const averageScore = average._avg.overallScore;

  const stats = [
    { label: "Open jobs", value: openJobs, icon: BriefcaseBusiness },
    { label: "Total applicants", value: active, icon: Users },
    { label: "Shortlisted", value: count.get("SHORTLISTED") ?? 0, icon: Star },
    {
      label: "Average score",
      value: averageScore === null ? "-" : Math.round(averageScore),
      icon: Gauge,
    },
  ];

  return (
    <>
      <RealtimeRefresh table="applications" />
      <FreshOnReturn />
      <PageHeader
        title="Dashboard"
        description={`Hiring at ${profile.companyName ?? "your company"}`}
        actions={
          <Button asChild>
            <Link href="/manager/jobs/new">
              <Plus /> New job
            </Link>
          </Button>
        }
      />

      <ul className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <li key={label}>
            <Card>
              <CardContent className="space-y-1">
                <p className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Icon className="size-4" aria-hidden /> {label}
                </p>
                <p className="text-3xl font-semibold tabular-nums">{value}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Card className="self-start">
          <CardHeader>
            <CardTitle>
              <h2>Pipeline</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {Object.entries(APPLICATION_STATUS_LABELS).map(([status, label]) => {
                const value = count.get(status as keyof typeof APPLICATION_STATUS_LABELS) ?? 0;
                return (
                  <li key={status} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-2">
                    <span className="text-sm">{label}</span>
                    <span className="bg-muted h-3 overflow-hidden rounded-full" aria-hidden>
                      <span
                        className="bg-primary block h-full rounded-full"
                        style={{ width: `${(value / largest) * 100}%` }}
                      />
                    </span>
                    <span className="text-right text-sm tabular-nums">{value}</span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        <Card className="min-w-0 self-start">
          <CardHeader>
            <CardTitle>
              <h2>Recent applications</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Nothing yet"
                description="New applications show up here live, without refreshing."
              />
            ) : (
              <ul aria-live="polite" className="divide-y">
                {recent.map((application) => (
                  <li key={application.id}>
                    <Link
                      href={`/manager/applications/${application.id}`}
                      className="hover:bg-muted/60 -mx-2 flex flex-col gap-2 rounded-lg px-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {application.candidate.fullName}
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
          </CardContent>
        </Card>
      </div>
    </>
  );
}
