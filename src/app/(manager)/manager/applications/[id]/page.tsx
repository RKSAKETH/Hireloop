import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import {
  ApplicationStatusProvider,
  ManagedStatusBadge,
} from "@/components/applicants/application-status-provider";
import { ArrowLeft, CheckCircle2, CircleAlert, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { ApplicantRail } from "@/components/applicants/applicant-rail";
import {
  EvidenceDocument,
  EvidenceProvider,
  EvidenceSkills,
} from "@/components/applicants/evidence";
import { BlindToggle } from "@/components/applicants/blind-toggle";
import { InterviewCard } from "@/components/interviews/interview-card";
import { MoveToInterviewing } from "@/components/interviews/move-to-interviewing";
import { ReviewKeys } from "@/components/applicants/review-keys";
import { NotesForm } from "@/components/applicants/notes-form";
import { ProfileView } from "@/components/applicants/profile-view";
import { QuestionsPanel } from "@/components/applicants/questions-panel";
import { ReprocessButton } from "@/components/applicants/reprocess-button";
import { ResumeViewer } from "@/components/applicants/resume-viewer";
import { ScoreBreakdown } from "@/components/applicants/score-breakdown";
import { StatusControls } from "@/components/applicants/status-controls";
import { ChatPanel } from "@/components/chat/chat-panel";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { PageHeader } from "@/components/shared/page-header";
import { ProcessingBadge } from "@/components/shared/status-badges";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { interviewQuestionSchema, parsedProfileSchema } from "@/lib/ai/schemas";
import { requireRole } from "@/lib/auth";
import { blindProfile, displayName, isMasked, maskedName } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { assertManagerOwnsApplication, orNotFound } from "@/lib/authz";
import { loadApplicationMessages } from "@/lib/chat-data";
import { managerApplicationDetailSelect } from "@/lib/dto";
import { currentInterview } from "@/lib/interview";
import { formatDate } from "@/lib/format";
import { canReprocess } from "@/lib/limits";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Applicant" };
export const maxDuration = 60; // question generation runs as an action on this page

function Panel({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-32">
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function PointList({
  items,
  icon: Icon,
  className,
}: {
  items: string[];
  icon: typeof CheckCircle2;
  className: string;
}) {
  if (items.length === 0) return <p className="text-muted-foreground text-sm">None listed.</p>;
  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((item, index) => (
        <li key={index} className="flex gap-2">
          <Icon className={`mt-0.5 size-4 shrink-0 ${className}`} aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default async function ApplicationPage({ params }: PageProps<"/manager/applications/[id]">) {
  const { id } = await params;
  const { user, profile: manager } = await requireRole("MANAGER");
  await orNotFound(assertManagerOwnsApplication(user.id, id));

  const [application, questionSet, messages, bookings, peers] = await Promise.all([
    prisma.application.findUniqueOrThrow({
      where: { id },
      select: managerApplicationDetailSelect,
    }),
    prisma.interviewQuestionSet.findFirst({
      // Rows without a model are generations still in flight.
      where: { applicationId: id, model: { not: null } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        questions: true,
        createdAt: true,
        scores: { select: { questionIndex: true, rating: true, note: true } },
      },
    }),
    loadApplicationMessages(id),
    prisma.interviewBooking.findMany({
      where: { applicationId: id },
      select: { startsAt: true, endsAt: true, status: true },
    }),
    // Ownership of this application was checked above, so these share its owner.
    prisma.application.findMany({
      where: { job: { applications: { some: { id } } } },
      orderBy: [{ overallScore: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }],
      select: {
        id: true,
        status: true,
        overallScore: true,
        similarityScore: true,
        skillScore: true,
        experienceScore: true,
        candidate: { select: { fullName: true } },
      },
    }),
  ]);

  const { candidate, job } = application;
  const parsed = parsedProfileSchema.safeParse(application.parsedProfile);
  const questions = z.array(interviewQuestionSchema).safeParse(questionSet?.questions);
  const conversationId = application.conversation?.id;
  const ready = application.processingStatus === "READY";

  const position = peers.findIndex((peer) => peer.id === id);
  const interview = currentInterview(bookings);
  const blind = await isBlindReview();
  // Hidden details are left out here, on the server, so they never reach the browser.
  const masked = isMasked(blind, application.status);
  const name = displayName(blind, application, candidate.fullName);
  const rail = peers.map((peer) => ({
    ...peer,
    candidate: { fullName: displayName(blind, peer, peer.candidate.fullName) },
  }));

  const contactLinks = [
    { label: "LinkedIn", href: candidate.linkedinUrl },
    { label: "GitHub", href: candidate.githubUrl },
  ];

  return (
    <ApplicationStatusProvider applicationId={id} status={application.status}>
      <RealtimeRefresh table="applications" />
      <FreshOnReturn />
      {/* data-wide lets the app shell use the full width for the three columns. */}
      <EvidenceProvider
        applicationId={id}
        masked={masked}
        skills={[
          ...application.matchedSkills.map((skill) => ({ skill, matched: true })),
          ...application.missingSkills.map((skill) => ({ skill, matched: false })),
        ]}
      >
        <div data-wide>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Button asChild variant="ghost" size="sm" className="-ml-2">
              <Link href={`/manager/jobs/${job.id}/applicants`}>
                <ArrowLeft /> All applicants
              </Link>
            </Button>
            <div className="flex flex-wrap items-center gap-3">
              <BlindToggle on={blind} />
              <ReviewKeys
                previousId={peers[position - 1]?.id ?? null}
                nextId={peers[position + 1]?.id ?? null}
              />
            </div>
          </div>
          <PageHeader
            title={name}
            description={
              <span className="flex flex-wrap items-center gap-2">
                {job.title} · applied {formatDate(application.createdAt)}
                <ManagedStatusBadge />
                <ProcessingBadge status={application.processingStatus} />
              </span>
            }
            actions={<StatusControls candidateName={name} />}
          />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[16rem_minmax(0,1fr)_25rem]">
            <ApplicantRail applicants={rail} currentId={id} />

            {/* The analysis comes first on small screens and sits on the right on large ones. */}
            <div className="min-w-0 space-y-6 lg:order-last">
              <InterviewCard interview={interview}>
                {interview?.state === "booked" && <MoveToInterviewing />}
              </InterviewCard>
              {application.suspiciousContent && (
                <Alert className="border-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                  <ShieldAlert />
                  <AlertTitle>Suspicious content detected</AlertTitle>
                  <AlertDescription className="text-current">
                    This resume appears to contain instructions aimed at an AI or an attempt to
                    influence scoring.{" "}
                    {masked
                      ? "Shortlist to open the original file."
                      : "Open the original file and judge for yourself."}{" "}
                    Nothing has been rejected automatically.
                  </AlertDescription>
                </Alert>
              )}

              {!ready && (
                <Panel title="Analysis">
                  <div className="space-y-3 text-sm" role="status">
                    <p>
                      {application.processingStatus === "FAILED"
                        ? (application.processingError ?? "Processing failed.")
                        : "The resume is being analyzed. This page updates automatically."}
                    </p>
                    {canReprocess(application) && <ReprocessButton applicationId={id} />}
                  </div>
                </Panel>
              )}

              {ready && application.overallScore !== null && (
                <>
                  <Panel title="Score breakdown">
                    <div className="space-y-4">
                      <ScoreBreakdown
                        overall={application.overallScore}
                        similarity={application.similarityScore ?? 0}
                        skills={application.skillScore ?? 0}
                        experience={application.experienceScore ?? 0}
                        minExperienceYears={job.minExperienceYears}
                      />
                      <EvidenceSkills />
                    </div>
                  </Panel>
                  <Panel title="AI summary">
                    <div className="space-y-4">
                      <p className="text-sm leading-relaxed">{application.summary}</p>
                      <div className="grid gap-4">
                        <section className="space-y-2">
                          <h3 className="text-sm font-semibold">Strengths</h3>
                          <PointList
                            items={application.strengths}
                            icon={CheckCircle2}
                            className="text-primary"
                          />
                        </section>
                        <section className="space-y-2">
                          <h3 className="text-sm font-semibold">Gaps</h3>
                          <PointList
                            items={application.gaps}
                            icon={CircleAlert}
                            className="text-destructive"
                          />
                        </section>
                      </div>
                      <p className="text-muted-foreground text-xs">
                        Written by AI from the resume. It can be wrong: check the original.
                      </p>
                    </div>
                  </Panel>
                </>
              )}

              {masked ? (
                <Panel title="Hidden for blind review" id="chat">
                  <p className="text-muted-foreground text-sm">
                    The name, contact details, cover note, resume and messages appear once you
                    shortlist {maskedName(id)}.
                  </p>
                </Panel>
              ) : (
                <>
                  <Panel title="Contact">
                    <dl className="space-y-1 text-sm break-words">
                      <dt className="sr-only">Email</dt>
                      <dd>
                        <a
                          href={`mailto:${candidate.email}`}
                          className="text-primary hover:underline"
                        >
                          {candidate.email}
                        </a>
                      </dd>
                      {candidate.phone && (
                        <>
                          <dt className="sr-only">Phone</dt>
                          <dd>{candidate.phone}</dd>
                        </>
                      )}
                      {contactLinks.map(
                        ({ label, href }) =>
                          href && (
                            <dd key={label}>
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline"
                              >
                                {label}
                              </a>
                            </dd>
                          ),
                      )}
                    </dl>
                  </Panel>
                  {application.coverNote && (
                    <Panel title="Cover note">
                      <p className="text-sm break-words whitespace-pre-wrap">
                        {application.coverNote}
                      </p>
                    </Panel>
                  )}
                  {conversationId && (
                    <Panel title="Chat" id="chat">
                      <ChatPanel
                        conversationId={conversationId}
                        currentUserId={user.id}
                        side="MANAGER"
                        initialMessages={messages}
                        closed={application.status === "WITHDRAWN"}
                        attendee={{ name: candidate.fullName, email: candidate.email }}
                        managerCalLink={manager.calLink}
                      />
                    </Panel>
                  )}
                </>
              )}
              <Panel title="Private notes">
                <NotesForm applicationId={id} initialNotes={application.managerNotes ?? ""} />
              </Panel>
            </div>

            <div className="min-w-0 space-y-6">
              {ready && <EvidenceDocument />}
              {!masked && (
                <Panel title="Resume">
                  <ResumeViewer applicationId={id} fileName={application.resumeFileName} />
                </Panel>
              )}
              {parsed.success && (
                <Panel title="Parsed profile">
                  <ProfileView profile={masked ? blindProfile(parsed.data) : parsed.data} />
                </Panel>
              )}

              <Panel title="Interview questions">
                <QuestionsPanel
                  applicationId={id}
                  questionSetId={questionSet?.id ?? null}
                  scores={Object.fromEntries(
                    (questionSet?.scores ?? []).map((score) => [
                      score.questionIndex,
                      { rating: score.rating, note: score.note ?? "" },
                    ]),
                  )}
                  questions={questions.success ? questions.data : []}
                  generatedAt={questionSet?.createdAt.toISOString() ?? null}
                  ready={ready && parsed.success}
                />
              </Panel>
            </div>
          </div>
        </div>
      </EvidenceProvider>
    </ApplicationStatusProvider>
  );
}
