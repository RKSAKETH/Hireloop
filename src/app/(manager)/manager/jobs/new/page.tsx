import type { Metadata } from "next";
import { JobForm } from "@/components/jobs/job-form";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "New job" };
export const maxDuration = 60; // saving a job also creates its embedding

export default async function NewJobPage() {
  await requireRole("MANAGER");
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New job" />
      <Card>
        <CardContent>
          <JobForm />
        </CardContent>
      </Card>
    </div>
  );
}
