import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChatPanel } from "@/components/chat/chat-panel";
import { WithdrawButton } from "@/components/jobs/withdraw-button";
import { PageHeader } from "@/components/shared/page-header";
import { ApplicationStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { assertCandidateOwnsApplication, orNotFound } from "@/lib/authz";
import { loadMessages } from "@/lib/chat-data";
import { candidateApplicationSelect, toCandidateApplicationDTO } from "@/lib/dto";
import { EMPLOYMENT_TYPE_LABELS, formatDate, WORK_MODE_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canChangeStatus } from "@/lib/status";

export const metadata: Metadata = { title: "Application" };

export default async function CandidateApplicationPage({
  params,
}: PageProps<"/candidate/applications/[id]">) {
  const { id } = await params;
  const { user, profile } = await requireRole("CANDIDATE");
  await orNotFound(assertCandidateOwnsApplication(user.id, id));

  // The candidate query: scores, AI output and notes are never selected.
  const row = await prisma.application.findUniqueOrThrow({
    where: { id },
    select: candidateApplicationSelect,
  });
  const application = toCandidateApplicationDTO(row);
  const { job, conversationId } = application;
  const messages = conversationId ? await loadMessages(conversationId) : [];

  const timeline = [
    { key: "applied", label: "Application submitted", at: application.appliedAt.toISOString() },
    ...messages
      .filter((message) => message.type === "SYSTEM")
      .map((message) => ({ key: message.id, label: message.body, at: message.createdAt })),
  ];

  return (
    <>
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
            <ApplicationStatusBadge status={application.status} />
          </span>
        }
        actions={
          canChangeStatus("CANDIDATE", application.status, "WITHDRAWN") ? (
            <WithdrawButton applicationId={id} />
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Status timeline</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="border-primary/40 ml-1 space-y-4 border-l-2 pl-4">
                {timeline.map((entry) => (
                  <li key={entry.key} className="relative">
                    <span
                      className="bg-primary absolute top-1.5 -left-[1.3rem] size-2.5 rounded-full"
                      aria-hidden
                    />
                    <p className="text-sm font-medium">{entry.label}</p>
                    <p className="text-muted-foreground text-xs">{formatDate(entry.at)}</p>
                  </li>
                ))}
              </ol>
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
    </>
  );
}
