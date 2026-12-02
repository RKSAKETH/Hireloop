import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { JobScope } from "@/components/jobs/job-scope";
import { PageHeader } from "@/components/shared/page-header";
import { ApplicationStatus } from "@/generated/prisma/enums";
import { requireRole } from "@/lib/auth";
import { formatPercent } from "@/lib/format";
import { buildInsights, describeHours, type StatusEvent } from "@/lib/insights";
import { prisma } from "@/lib/prisma";
import { applicationScope } from "@/lib/scope";
import { getJobScope } from "@/lib/scope-server";

export const metadata: Metadata = { title: "Insights" };

// Plenty for one manager, and it keeps the page quick.
const EVENT_LIMIT = 5000;

const eventMeta = z.object({ status: z.enum(ApplicationStatus) });

function Section({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="text-2xl">
          {title}
        </h2>
        {note && <p className="text-muted-foreground text-sm">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export default async function InsightsPage() {
  const { user } = await requireRole("MANAGER");
  const { jobs, selected } = await getJobScope(user.id);
  const jobId = selected?.id ?? null;

  const [applications, rows] = await Promise.all([
    prisma.application.findMany({
      where: applicationScope(user.id, jobId),
      select: {
        id: true,
        jobId: true,
        createdAt: true,
        status: true,
        processingStatus: true,
        overallScore: true,
        missingSkills: true,
      },
    }),
    prisma.message.findMany({
      where: {
        type: "SYSTEM",
        conversation: { managerId: user.id, ...(jobId ? { application: { jobId } } : {}) },
      },
      orderBy: { createdAt: "desc" },
      take: EVENT_LIMIT,
      select: { createdAt: true, meta: true, conversation: { select: { applicationId: true } } },
    }),
  ]);

  const events: StatusEvent[] = rows.flatMap((row) => {
    const meta = eventMeta.safeParse(row.meta);
    return meta.success
      ? [
          {
            applicationId: row.conversation.applicationId,
            status: meta.data.status,
            at: row.createdAt,
          },
        ]
      : [];
  });
  const insights = buildInsights(applications, events);
  const titles = new Map(jobs.map((job) => [job.id, job.title]));
  const busiest = Math.max(1, ...insights.weekly.map((week) => week.count));
  const topMissing = Math.max(1, ...insights.missingSkills.map((item) => item.count));
  const scoredTotal = insights.scoreBands.reduce((sum, band) => sum + band.count, 0);

  const shortlisted = insights.funnel[1];
  const stats = [
    { label: "Applications", value: String(insights.total) },
    {
      label: "Shortlisted",
      value: insights.total ? formatPercent(shortlisted?.share ?? 0) : "-",
    },
    {
      label: "Median time to a first decision",
      value: describeHours(insights.firstDecision.median),
      basis: `${insights.firstDecision.count} decided`,
    },
    {
      label: "Median time to an offer",
      value:
        insights.timeToOffer.median === null
          ? "-"
          : describeHours(insights.timeToOffer.median * 24),
      basis: `${insights.timeToOffer.count} offered`,
    },
  ];

  return (
    <>
      <PageHeader
        title="Insights"
        description={
          selected
            ? `${selected.title}: how it is going, from its applications and status changes.`
            : "How your hiring is going, from the applications and status changes you already have."
        }
      />
      <JobScope jobs={jobs} selectedId={jobId} />

      {insights.total === 0 ? (
        <p className="border-foreground bg-card border-y p-6 text-sm">
          Nothing to show yet. Figures appear once candidates apply.
        </p>
      ) : (
        <div className="space-y-12">
          <dl className="border-foreground bg-card grid grid-cols-2 border-y lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col-reverse gap-1 border-r p-4 last:border-r-0"
              >
                <dt className="text-muted-foreground text-sm">
                  {stat.label}
                  {stat.basis && <span className="block text-xs">{stat.basis}</span>}
                </dt>
                <dd className="font-serif text-3xl leading-none tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-12 lg:grid-cols-2">
            <Section
              id="funnel"
              title="Where applicants get to"
              note="Share of everyone who applied"
            >
              <ol className="border-foreground space-y-3 border-t pt-4">
                {insights.funnel.map((step) => (
                  <li
                    key={step.label}
                    className="grid grid-cols-[7rem_1fr_6rem] items-center gap-3"
                  >
                    <span className="text-sm">{step.label}</span>
                    <span className="bg-muted h-4 overflow-hidden" aria-hidden>
                      <span
                        className="bg-foreground block h-full"
                        style={{ width: `${step.share * 100}%` }}
                      />
                    </span>
                    <span className="text-right font-mono text-sm tabular-nums">
                      {step.count} · {formatPercent(step.share)}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="text-muted-foreground text-sm">
                {insights.rejected} rejected and {insights.withdrawn} withdrawn. A person counts at
                every stage they ever reached, not only the one they are in now.
              </p>
            </Section>

            <Section id="weekly" title="Applications per week" note="The last eight weeks">
              <ol className="border-foreground flex h-44 items-end gap-2 border-b pt-4">
                {insights.weekly.map((week) => (
                  <li
                    key={week.weekStart.toISOString()}
                    className="flex h-full flex-1 flex-col justify-end"
                  >
                    <span className="mb-1 text-center font-mono text-xs tabular-nums">
                      {week.count}
                    </span>
                    <span
                      aria-hidden
                      className="bg-primary block min-h-px"
                      style={{ height: `${(week.count / busiest) * 100}%` }}
                    />
                    <span className="sr-only">
                      Week of {week.weekStart.toISOString().slice(0, 10)}: {week.count}
                    </span>
                  </li>
                ))}
              </ol>
              <ol className="text-muted-foreground flex gap-2 text-center text-xs" aria-hidden>
                {insights.weekly.map((week) => (
                  <li key={week.weekStart.toISOString()} className="flex-1">
                    {new Intl.DateTimeFormat("en-GB", {
                      day: "numeric",
                      month: "short",
                      timeZone: "UTC",
                    }).format(week.weekStart)}
                  </li>
                ))}
              </ol>
            </Section>

            <Section id="scores" title="How the scores fall" note={`${scoredTotal} analysed`}>
              <ul className="border-foreground space-y-3 border-t pt-4">
                {insights.scoreBands.map((band) => (
                  <li
                    key={band.label}
                    className="grid grid-cols-[10rem_1fr_2rem] items-center gap-3"
                  >
                    <span className="text-sm">{band.label}</span>
                    <span className="bg-muted h-4 overflow-hidden" aria-hidden>
                      <span
                        className="bg-amber-ink block h-full"
                        style={{ width: `${scoredTotal ? (band.count / scoredTotal) * 100 : 0}%` }}
                      />
                    </span>
                    <span className="text-right font-mono text-sm tabular-nums">{band.count}</span>
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground text-sm">
                Scores order a list for review. They are not a measure of a person.
              </p>
            </Section>

            <Section
              id="missing"
              title="Skills applicants most often lack"
              note="Among analysed resumes"
            >
              {insights.missingSkills.length === 0 ? (
                <p className="text-muted-foreground border-t pt-3 text-sm">
                  No required skills are missing so far.
                </p>
              ) : (
                <ul className="border-foreground space-y-3 border-t pt-4">
                  {insights.missingSkills.map((item) => (
                    <li
                      key={item.skill}
                      className="grid grid-cols-[8rem_1fr_5rem] items-center gap-3"
                    >
                      <span className="truncate text-sm">{item.skill}</span>
                      <span className="bg-muted h-4 overflow-hidden" aria-hidden>
                        <span
                          className="bg-destructive block h-full"
                          style={{ width: `${(item.count / topMissing) * 100}%` }}
                        />
                      </span>
                      <span className="text-right font-mono text-sm tabular-nums">
                        {item.count} · {formatPercent(item.share)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-muted-foreground text-sm">
                If almost everyone lacks a skill, it may be too demanding, or worded in a way
                resumes do not use.
              </p>
            </Section>
          </div>

          {!selected && (
            <Section id="jobs" title="By job">
              <div className="border-foreground bg-card overflow-x-auto border-y">
                <table className="w-full min-w-[34rem] text-sm">
                  <caption className="sr-only">Hiring figures for each job</caption>
                  <thead>
                    <tr className="border-b text-left">
                      <th scope="col" className="p-3 font-medium">
                        Job
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        Applicants
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        To review
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        Shortlisted
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        Median first decision
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {insights.jobs.map((job) => (
                      <tr key={job.jobId}>
                        <th scope="row" className="p-3 text-left font-serif text-lg font-medium">
                          <Link
                            href={`/manager/jobs/${job.jobId}/applicants`}
                            className="hover:underline"
                          >
                            {titles.get(job.jobId) ?? "Job"}
                          </Link>
                        </th>
                        <td className="p-3 font-mono tabular-nums">{job.applicants}</td>
                        <td className="p-3 font-mono tabular-nums">{job.awaitingReview}</td>
                        <td className="p-3 font-mono tabular-nums">{job.shortlisted}</td>
                        <td className="p-3">{describeHours(job.medianHoursToDecision)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          <p className="text-muted-foreground text-xs">
            With only a few applications these figures say little. Times run from the moment someone
            applies to the moment you first shortlist, interview, offer or reject them.
          </p>
        </div>
      )}
    </>
  );
}
