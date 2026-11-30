import { ExternalLink, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JobForm } from "@/components/jobs/job-form";
import { JobStatusButton } from "@/components/jobs/job-status-button";
import { PageHeader } from "@/components/shared/page-header";
import { JobStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { assertManagerOwnsJob, orNotFound } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Edit job" };
export const maxDuration = 60;

export default async function EditJobPage({ params }: PageProps<"/manager/jobs/[id]">) {
  const { id } = await params;
  const { user } = await requireRole("MANAGER");
  await orNotFound(assertManagerOwnsJob(user.id, id));

  const job = await prisma.job.findUniqueOrThrow({
    where: { id },
    select: {
      slug: true,
      title: true,
      description: true,
      location: true,
      workMode: true,
      employmentType: true,
      requiredSkills: true,
      niceToHaveSkills: true,
      minExperienceYears: true,
      status: true,
    },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={job.title}
        description={<JobStatusBadge status={job.status} />}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/manager/jobs/${id}/applicants`}>
                <Users /> Applicants
              </Link>
            </Button>
            {job.status === "OPEN" && (
              <Button asChild variant="ghost">
                <Link href={`/jobs/${job.slug}`}>
                  <ExternalLink /> Public page
                </Link>
              </Button>
            )}
            <JobStatusButton jobId={id} status={job.status} />
          </>
        }
      />
      <Card>
        <CardContent>
          <JobForm
            jobId={id}
            values={{
              title: job.title,
              description: job.description,
              location: job.location ?? "",
              workMode: job.workMode,
              employmentType: job.employmentType,
              requiredSkills: job.requiredSkills.join(", "),
              niceToHaveSkills: job.niceToHaveSkills.join(", "),
              minExperienceYears: job.minExperienceYears,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
