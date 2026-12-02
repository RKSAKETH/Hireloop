import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import {
  LiveApplication,
  LiveJourney,
  LiveStatusBadge,
  LiveTimeline,
  LiveWithdrawButton,
} from "@/components/jobs/live-application";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChatPanel } from "@/components/chat/chat-panel";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { assertCandidateOwnsApplication, orNotFound } from "@/lib/authz";
import { loadApplicationMessages } from "@/lib/chat-data";
import { candidateApplicationSelect, toCandidateApplicationDTO } from "@/lib/dto";
import { InterviewCard } from "@/components/interviews/interview-card";
import { currentInterview } from "@/lib/interview";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Application" };

export default async function CandidateApplicationPage({
  params,
}: PageProps<"/candidate/applications/[id]">) {
  const { id } = await params;
  const { user, profile } = await requireRole("CANDIDATE");
  await orNotFound(assertCandidateOwnsApplication(user.id, id));

  // The candidate query: scores, AI output and notes are never selected.
  const [row, messages, bookings] = await Promise.all([
    prisma.application.findUniqueOrThrow({ where: { id }, select: candidateApplicationSelect }),
    loadApplicationMessages(id),
    // Only the times: nothing the hiring side keeps about the candidate.
    prisma.interviewBooking.findMany({
      where: { applicationId: id },
      select: { startsAt: true, endsAt: true, status: true },
    }),
  ]);
  const application = toCandidateApplicationDTO(row);
  const { job, conversationId } = application;

  return (
    <LiveApplication
      status={application.status}
      statusChangedAt={application.statusChangedAt?.toISOString() ?? null}
      initialMessages={messages}
    >
      <FreshOnReturn />
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2">
        <Link href="/candidate/applications">
          <ArrowLeft /> My applications
        </Link>
      </Button>
      <PageHeader
        title={job.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {job.companyName}
            <LiveStatusBadge />
          </span>
        }
        actions={<LiveWithdrawButton applicationId={id} />}
      />

      <LiveJourney className="mb-6" />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 space-y-6">
          <InterviewCard interview={currentInterview(bookings)} />
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Status timeline</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LiveTimeline appliedAt={application.appliedAt.toISOString()} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <h2>The job</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-muted-foreground text-sm">
                {[
                  job.location,
                  WORK_MODE_LABELS[job.workMode],
                  EMPLOYMENT_TYPE_LABELS[job.employmentType],
                  job.status === "CLOSED" ? "Closed to new applicants" : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="line-clamp-6 text-sm break-words whitespace-pre-wrap">
                {job.description}
              </p>
              {job.status === "OPEN" && (
                <Button asChild variant="link" className="px-0">
                  <Link href={`/jobs/${job.slug}`}>Read the full description</Link>
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <h2>What you sent</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="break-all">Resume: {application.resumeFileName}</p>
              <p className="break-words whitespace-pre-wrap">
                {application.coverNote ?? "No cover note."}
              </p>
            </CardContent>
          </Card>
        </div>

        {conversationId && (
          <Card id="chat" className="min-w-0 scroll-mt-32 self-start">
            <CardHeader>
              <CardTitle>
                <h2>Messages with {job.managerName}</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ChatPanel
                conversationId={conversationId}
                currentUserId={user.id}
                side="CANDIDATE"
                initialMessages={messages}
                closed={application.status === "WITHDRAWN"}
                attendee={{ name: profile.fullName, email: profile.email }}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </LiveApplication>
  );
}
