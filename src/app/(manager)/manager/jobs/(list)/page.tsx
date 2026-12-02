import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { BriefcaseBusiness, Plus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { JobStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { formatDate, WORK_MODE_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Posted Jobs" };

export default async function ManagerJobsPage() {
  const { user } = await requireRole("MANAGER");
  const jobs = await prisma.job.findMany({
    where: { managerId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      status: true,
      workMode: true,
      createdAt: true,
      applications: {
        where: { status: { not: "WITHDRAWN" } },
        select: { status: true, overallScore: true },
      },
    },
  });

  const newJob = (
    <Button asChild>
      <Link href="/manager/jobs/new">
        <Plus /> New job
      </Link>
    </Button>
  );

  return (
    <>
      <FreshOnReturn />
      <PageHeader
        title="Posted Jobs"
        description="Create, publish and close your roles."
        actions={newJob}
      />
      {jobs.length === 0 ? (
        <EmptyState
          icon={BriefcaseBusiness}
          title="No jobs yet"
          description="Post your first job to start receiving applications."
          action={newJob}
        />
      ) : (
        <ul className="border-foreground bg-card divide-y border-y">
          {jobs.map((job) => {
            const waiting = job.applications.filter((item) => item.status === "SUBMITTED").length;
            const scores = job.applications.flatMap((item) => item.overallScore ?? []);
            const figures = [
              { label: "Applicants", value: job.applications.length },
              { label: "To review", value: waiting },
              { label: "Top score", value: scores.length ? Math.round(Math.max(...scores)) : "-" },
            ];
            return (
              <li
                key={job.id}
                className="grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center md:gap-8"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/manager/jobs/${job.id}`}
                      className="font-serif text-xl font-medium break-words hover:underline"
                    >
                      {job.title}
                    </Link>
                    <JobStatusBadge status={job.status} />
                  </div>
                  <p className="text-muted-foreground text-sm">
                    {WORK_MODE_LABELS[job.workMode]} · Created {formatDate(job.createdAt)}
                  </p>
                </div>
                <dl className="flex gap-8">
                  {figures.map((figure) => (
                    <div key={figure.label} className="flex flex-col-reverse">
                      <dt className="text-muted-foreground text-xs">{figure.label}</dt>
                      <dd className="font-serif text-3xl leading-none tabular-nums">
                        {figure.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/manager/jobs/${job.id}`}>Edit</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href={`/manager/jobs/${job.id}/applicants`}>
                      <Users /> Review
                    </Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
