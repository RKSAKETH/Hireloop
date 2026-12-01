import { Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import {
  ApplicationStatusProvider,
  ManagedStatusBadge,
} from "@/components/applicants/application-status-provider";
import { JobViews } from "@/components/applicants/job-views";
import { RowActions } from "@/components/applicants/row-actions";
import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ScoreReceipt, scorePoints } from "@/components/shared/score-receipt";
import { Button } from "@/components/ui/button";
import { parsedProfileSchema } from "@/lib/ai/schemas";
import { requireRole } from "@/lib/auth";
import { assertManagerOwnsJob, orNotFound } from "@/lib/authz";
import { displayName } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { COMPARE_MAX, COMPARE_MIN, compareIds } from "@/lib/compare";
import { prisma } from "@/lib/prisma";
import { skillKey } from "@/lib/skills";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Compare applicants" };

export default async function ComparePage({
  params,
  searchParams,
}: PageProps<"/manager/jobs/[id]/compare">) {
  const { id } = await params;
  const { user } = await requireRole("MANAGER");
  const job = await orNotFound(assertManagerOwnsJob(user.id, id));
  const ids = compareIds((await searchParams).id);
  const blind = await isBlindReview();

  const [details, rows] = await Promise.all([
    prisma.job.findUniqueOrThrow({ where: { id }, select: { requiredSkills: true } }),
    // Filtering by job keeps other people's applications out, whatever the address says.
    prisma.application.findMany({
      where: { jobId: id, id: { in: ids } },
      select: {
        id: true,
        status: true,
        overallScore: true,
        similarityScore: true,
        skillScore: true,
        experienceScore: true,
        matchedSkills: true,
        strengths: true,
        gaps: true,
        parsedProfile: true,
        candidate: { select: { fullName: true } },
      },
    }),
  ]);
  // Shown in the order they were picked.
  const applicants = ids.flatMap((wanted) => rows.find((row) => row.id === wanted) ?? []);
  const back = `/manager/jobs/${z.uuid().parse(id)}/applicants`;

  if (applicants.length < COMPARE_MIN) {
    return (
      <>
        <PageHeader title={`Compare applicants for ${job.title}`} />
        <EmptyState
          icon={Users}
          title={`Pick ${COMPARE_MIN} or ${COMPARE_MAX} applicants`}
          description="Tick them in the applicant list, then press Compare selected."
          action={
            <Button asChild>
              <Link href={back}>Go to the list</Link>
            </Button>
          }
        />
      </>
    );
  }

  const columns = applicants.map((applicant) => {
    const profile = parsedProfileSchema.safeParse(applicant.parsedProfile);
    return {
      ...applicant,
      name: displayName(blind, applicant, applicant.candidate.fullName),
      years: profile.success ? profile.data.totalExperienceYears : null,
      points: scorePoints({
        similarity: applicant.similarityScore ?? 0,
        skills: applicant.skillScore ?? 0,
        experience: applicant.experienceScore ?? 0,
      }),
      has: new Set(applicant.matchedSkills.map(skillKey)),
    };
  });
  type Column = (typeof columns)[number];
  const scored = (column: Column) => column.overallScore !== null;
  const highest = (read: (column: Column) => number | null) =>
    Math.max(...columns.map((column) => read(column) ?? -1));

  const figures = [
    {
      label: "Similarity",
      max: "/ 50",
      read: (c: Column) => (scored(c) ? c.points.similarity : null),
    },
    {
      label: "Skill points",
      max: "/ 35",
      read: (c: Column) => (scored(c) ? c.points.skills : null),
    },
    {
      label: "Experience",
      max: "/ 15",
      read: (c: Column) => (scored(c) ? c.points.experience : null),
    },
    { label: "Years", max: "years", read: (c: Column) => c.years },
  ];
  const best = highest((column) => column.overallScore);

  return (
    <div data-wide>
      <RealtimeRefresh table="applications" />
      <FreshOnReturn />
      <PageHeader
        title={`Compare applicants for ${job.title}`}
        description="The highest figure in each row is bold. The decision is yours."
      />
      <JobViews jobId={id} current="compare" blind={blind} />

      <div className="border-foreground bg-card overflow-x-auto border-y">
        <table className="w-full min-w-[44rem] table-fixed text-sm">
          <caption className="sr-only">Applicants side by side</caption>
          <thead>
            <tr className="border-foreground border-b align-bottom">
              <td className="w-40 p-4" />
              {columns.map((column) => (
                <th key={column.id} scope="col" className="space-y-2 p-4 text-left align-bottom">
                  <span
                    className={cn(
                      "block font-serif text-7xl leading-none font-medium tabular-nums",
                      column.overallScore === best && "text-primary",
                    )}
                  >
                    {column.overallScore === null ? "-" : Math.round(column.overallScore)}
                  </span>
                  {scored(column) && (
                    <ScoreReceipt
                      similarity={column.similarityScore ?? 0}
                      skills={column.skillScore ?? 0}
                      experience={column.experienceScore ?? 0}
                    />
                  )}
                  <Link
                    href={`/manager/applications/${column.id}`}
                    className="block font-serif text-xl break-words hover:underline"
                  >
                    {column.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {figures.map((figure) => {
              const top = highest(figure.read);
              return (
                <tr key={figure.label}>
                  <th scope="row" className="p-4 text-left font-medium">
                    {figure.label}
                  </th>
                  {columns.map((column) => {
                    const value = figure.read(column);
                    return (
                      <td
                        key={column.id}
                        className={cn("p-4 font-mono tabular-nums", value === top && "font-bold")}
                      >
                        {value === null ? "-" : `${Number(value.toFixed(1))} ${figure.max}`}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {details.requiredSkills.map((skill) => (
              <tr key={skill}>
                <th scope="row" className="p-4 text-left font-medium break-words">
                  {skill}
                </th>
                {columns.map((column) => (
                  <td key={column.id} className="p-4">
                    {!scored(column) ? (
                      <span className="text-muted-foreground">Not analyzed</span>
                    ) : column.has.has(skillKey(skill)) ? (
                      <span className="bg-mark text-mark-foreground px-2 py-1 font-medium">
                        Found
                      </span>
                    ) : (
                      <span className="border-destructive text-destructive border border-dashed px-2 py-1">
                        Missing
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {(["strengths", "gaps"] as const).map((field) => (
              <tr key={field} className="align-top">
                <th scope="row" className="p-4 text-left font-medium">
                  {field === "strengths" ? "Strengths" : "Gaps"}
                </th>
                {columns.map((column) => (
                  <td key={column.id} className="p-4">
                    {column[field].length === 0 ? (
                      <span className="text-muted-foreground">None listed</span>
                    ) : (
                      <ul className="list-disc space-y-1 pl-4">
                        {column[field].map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="align-top">
              <th scope="row" className="p-4 text-left font-medium">
                Decision
              </th>
              {columns.map((column) => (
                <td key={column.id} className="p-4">
                  <ApplicationStatusProvider applicationId={column.id} status={column.status}>
                    <div className="space-y-3">
                      <ManagedStatusBadge />
                      <div className="[&>div]:flex-wrap [&>div]:justify-start">
                        <RowActions applicationId={column.id} candidateName={column.name} />
                      </div>
                    </div>
                  </ApplicationStatusProvider>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mt-3 text-xs">
        Strengths and gaps are written by AI from each resume and can be wrong.
      </p>
    </div>
  );
}
