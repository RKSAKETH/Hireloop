import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { BriefcaseBusiness, Plus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { JobStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { formatDate, WORK_MODE_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Jobs" };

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
      _count: { select: { applications: { where: { status: { not: "WITHDRAWN" } } } } },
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
        title="Jobs"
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
        <ul className="space-y-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Card>
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/manager/jobs/${job.id}`}
                        className="font-semibold break-words hover:underline"
                      >
                        {job.title}
                      </Link>
                      <JobStatusBadge status={job.status} />
                    </div>
                    <p className="text-muted-foreground text-sm">
                      {WORK_MODE_LABELS[job.workMode]} · Created {formatDate(job.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/manager/jobs/${job.id}`}>Edit</Link>
                    </Button>
                    <Button asChild size="sm">
                      <Link href={`/manager/jobs/${job.id}/applicants`}>
                        <Users /> {job._count.applications} applicants
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
