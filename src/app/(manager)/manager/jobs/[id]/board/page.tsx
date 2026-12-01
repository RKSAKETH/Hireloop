import type { Metadata } from "next";
import { JobViews } from "@/components/applicants/job-views";
import { PipelineBoard } from "@/components/applicants/pipeline-board";
import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { PageHeader } from "@/components/shared/page-header";
import { requireRole } from "@/lib/auth";
import { assertManagerOwnsJob, orNotFound } from "@/lib/authz";
import { displayName } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pipeline" };

export default async function BoardPage({ params }: PageProps<"/manager/jobs/[id]/board">) {
  const { id } = await params;
  const { user } = await requireRole("MANAGER");
  const job = await orNotFound(assertManagerOwnsJob(user.id, id));
  const blind = await isBlindReview();

  const applications = await prisma.application.findMany({
    where: { jobId: id },
    orderBy: [{ overallScore: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }],
    select: {
      id: true,
      status: true,
      overallScore: true,
      similarityScore: true,
      skillScore: true,
      experienceScore: true,
      suspiciousContent: true,
      candidate: { select: { fullName: true } },
    },
  });
  const active = applications.filter((application) => application.status !== "WITHDRAWN");
  const withdrawn = applications.length - active.length;
  // Names are replaced here, on the server, so hidden ones never reach the browser.
  const cards = active.map(({ candidate, suspiciousContent, ...application }) => ({
    ...application,
    name: displayName(blind, application, candidate.fullName),
    suspicious: suspiciousContent,
  }));

  return (
    <div data-wide>
      <RealtimeRefresh table="applications" />
      <FreshOnReturn />
      <PageHeader
        title={`Pipeline for ${job.title}`}
        description={`Drag a card or use its menu. Nobody moves unless you move them.${
          withdrawn ? ` ${withdrawn} withdrawn not shown.` : ""
        }`}
      />
      <JobViews jobId={id} current="board" blind={blind} />
      <PipelineBoard cards={cards} />
    </div>
  );
}
