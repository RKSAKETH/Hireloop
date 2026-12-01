import {
  ApplicationStatusProvider,
  ManagedStatusBadge,
} from "@/components/applicants/application-status-provider";
import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { Pencil, ShieldAlert, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JobViews } from "@/components/applicants/job-views";
import { RowActions } from "@/components/applicants/row-actions";
import { ReprocessButton } from "@/components/applicants/reprocess-button";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/shared/native-select";
import { PageHeader } from "@/components/shared/page-header";
import { MatchChips } from "@/components/shared/skill-chips";
import { ScoreReceipt } from "@/components/shared/score-receipt";
import { ProcessingBadge, ScoreBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Prisma } from "@/generated/prisma/client";
import { parsedProfileSchema } from "@/lib/ai/schemas";
import { requireRole } from "@/lib/auth";
import { displayName, isMasked } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { assertManagerOwnsJob, orNotFound } from "@/lib/authz";
import { managerApplicantSelect } from "@/lib/dto";
import { APPLICATION_STATUS_LABELS, formatDate } from "@/lib/format";
import { canReprocess } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { skillKey } from "@/lib/skills";
import { applicantFilterSchema } from "@/lib/validation/application";

export const metadata: Metadata = { title: "Applicants" };

const SORT_ORDER: Record<
  "score" | "newest" | "oldest",
  Prisma.ApplicationOrderByWithRelationInput[]
> = {
  score: [{ overallScore: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }],
  newest: [{ createdAt: "desc" }],
  oldest: [{ createdAt: "asc" }],
};

export default async function ApplicantsPage({
  params,
  searchParams,
}: PageProps<"/manager/jobs/[id]/applicants">) {
  const { id } = await params;
  const { user } = await requireRole("MANAGER");
  const job = await orNotFound(assertManagerOwnsJob(user.id, id));

  const blind = await isBlindReview();
  const raw = await searchParams;
  const filters = applicantFilterSchema.parse({
    status: raw.status || undefined,
    minScore: raw.minScore || undefined,
    skill: raw.skill ?? "",
    q: raw.q ?? "",
    sort: raw.sort ?? "score",
  });

  const rows = await prisma.application.findMany({
    where: {
      jobId: id,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.minScore !== undefined ? { overallScore: { gte: filters.minScore } } : {}),
      ...(filters.q && !blind
        ? { candidate: { fullName: { contains: filters.q, mode: "insensitive" } } }
        : {}),
    },
    orderBy: SORT_ORDER[filters.sort],
    select: { ...managerApplicantSelect, parsedProfile: true },
  });

  // Skill spellings vary, so this filter compares normalized names in code.
  const wanted = skillKey(filters.skill);
  const applicants = wanted
    ? rows.filter((row) => {
        const profile = parsedProfileSchema.safeParse(row.parsedProfile);
        return profile.success && profile.data.skills.some((skill) => skillKey(skill) === wanted);
      })
    : rows;

  const filtered = Boolean(
    filters.status || filters.minScore !== undefined || filters.q || filters.skill,
  );
  const now = new Date();

  return (
    <>
      <RealtimeRefresh table="applications" />
      <FreshOnReturn />
      <PageHeader
        title={`Applicants for ${job.title}`}
        description={`${applicants.length} shown. Scores assist your review; you make every decision.`}
        actions={
          <Button asChild variant="outline">
            <Link href={`/manager/jobs/${id}`}>
              <Pencil /> Edit job
            </Link>
          </Button>
        }
      />

      <JobViews jobId={id} current="list" blind={blind} />

      <form
        method="get"
        className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_10rem_8rem_9rem_auto]"
      >
        <Input
          name="q"
          defaultValue={blind ? "" : filters.q}
          placeholder={blind ? "Name search is off in blind review" : "Search name"}
          aria-label="Search name"
          disabled={blind}
        />
        <Input
          name="skill"
          defaultValue={filters.skill}
          placeholder="Has skill"
          aria-label="Filter by skill"
        />
        <NativeSelect name="status" defaultValue={filters.status ?? ""} aria-label="Status">
          <option value="">Any status</option>
          {Object.entries(APPLICATION_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <Input
          name="minScore"
          type="number"
          min={0}
          max={100}
          defaultValue={filters.minScore ?? ""}
          placeholder="Min score"
          aria-label="Minimum score"
        />
        <NativeSelect name="sort" defaultValue={filters.sort} aria-label="Sort by">
          <option value="score">Top score</option>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </NativeSelect>
        <div className="flex gap-2">
          <Button type="submit">Filter</Button>
          {filtered && (
            <Button asChild variant="ghost">
              <Link href={`/manager/jobs/${id}/applicants`}>Clear</Link>
            </Button>
          )}
        </div>
      </form>

      {applicants.length > 1 && (
        <form
          id="compare"
          method="get"
          action={`/manager/jobs/${id}/compare`}
          className="mb-3 flex flex-wrap items-center gap-3"
        >
          <Button type="submit" variant="outline" size="sm">
            Compare selected
          </Button>
          <p className="text-muted-foreground text-sm">Tick two or three applicants.</p>
        </form>
      )}

      {applicants.length === 0 ? (
        <EmptyState
          icon={Users}
          title={filtered ? "No applicants match" : "No applicants yet"}
          description={
            filtered
              ? "Try loosening the filters."
              : "Applications appear here automatically once candidates apply."
          }
        />
      ) : (
        <div className="border-foreground bg-card overflow-x-auto border-y">
          <Table className="max-md:block">
            <TableHeader className="max-md:hidden">
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Analysis</TableHead>
                <TableHead className="min-w-56">Required skills</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="max-md:block">
              {applicants.map((applicant) => (
                <ApplicationStatusProvider
                  key={applicant.id}
                  applicationId={applicant.id}
                  status={applicant.status}
                >
                  <TableRow className="max-md:flex max-md:flex-col max-md:items-start max-md:py-3 max-md:*:py-1 max-md:*:whitespace-normal">
                    <TableCell>
                      {applicants.length > 1 && (
                        <input
                          type="checkbox"
                          name="id"
                          value={applicant.id}
                          form="compare"
                          aria-label={`Compare ${displayName(blind, applicant, applicant.candidate.fullName)}`}
                          className="accent-primary float-left mt-1.5 mr-3 size-4"
                        />
                      )}
                      <Link
                        href={`/manager/applications/${applicant.id}`}
                        className="font-serif text-lg font-medium hover:underline"
                      >
                        {displayName(blind, applicant, applicant.candidate.fullName)}
                      </Link>
                      <p className="text-muted-foreground max-w-48 truncate text-xs">
                        {isMasked(blind, applicant.status)
                          ? "Hidden until shortlisted"
                          : applicant.candidate.headline}
                      </p>
                      {applicant.suspiciousContent && (
                        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                          <ShieldAlert className="size-3.5" aria-hidden /> Check resume
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="w-32 space-y-1.5">
                        <ScoreBadge score={applicant.overallScore} />
                        {applicant.overallScore !== null && (
                          <ScoreReceipt
                            className="h-2"
                            similarity={applicant.similarityScore ?? 0}
                            skills={applicant.skillScore ?? 0}
                            experience={applicant.experienceScore ?? 0}
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <ProcessingBadge status={applicant.processingStatus} />
                        {applicant.processingError && (
                          <p className="text-destructive max-w-48 text-xs whitespace-normal">
                            {applicant.processingError}
                          </p>
                        )}
                        {canReprocess(applicant, now) && (
                          <ReprocessButton applicationId={applicant.id} />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {applicant.processingStatus === "READY" ? (
                        <MatchChips
                          matched={applicant.matchedSkills}
                          missing={applicant.missingSkills}
                          limit={6}
                        />
                      ) : (
                        <span className="text-muted-foreground text-xs">Pending</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <ManagedStatusBadge />
                    </TableCell>
                    <TableCell>{formatDate(applicant.createdAt)}</TableCell>
                    <TableCell>
                      <RowActions
                        applicationId={applicant.id}
                        candidateName={displayName(blind, applicant, applicant.candidate.fullName)}
                      />
                    </TableCell>
                  </TableRow>
                </ApplicationStatusProvider>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
