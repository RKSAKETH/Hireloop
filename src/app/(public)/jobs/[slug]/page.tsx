import { ArrowLeft, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ApplyForm } from "@/components/jobs/apply-form";
import { SkillList } from "@/components/shared/skill-chips";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getViewer } from "@/lib/auth";
import { publicJobSelect } from "@/lib/dto";
import { EMPLOYMENT_TYPE_LABELS, formatDate, WORK_MODE_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

// Only OPEN jobs are public. Drafts and closed jobs look like they do not exist.
const getOpenJob = cache((slug: string) =>
  prisma.job.findFirst({ where: { slug, status: "OPEN" }, select: publicJobSelect }),
);

export async function generateMetadata({ params }: PageProps<"/jobs/[slug]">): Promise<Metadata> {
  const job = await getOpenJob((await params).slug);
  return { title: job ? job.title : "Job not found" };
}

async function ApplySection({ jobId, slug }: { jobId: string; slug: string }) {
  const viewer = await getViewer();
  const next = encodeURIComponent(`/jobs/${slug}`);

  if (!viewer) {
    return (
      <Button asChild size="lg" className="w-full">
        <Link href={`/login?next=${next}`}>Sign in to apply</Link>
      </Button>
    );
  }
  if (!viewer.profile) {
    return (
      <Button asChild size="lg" className="w-full">
        <Link href={`/onboarding?next=${next}`}>Finish your profile to apply</Link>
      </Button>
    );
  }
  if (viewer.profile.role === "MANAGER") {
    return (
      <p className="text-muted-foreground text-sm">
        You are signed in as a hiring manager. Only candidate accounts can apply.
      </p>
    );
  }

  const existing = await prisma.application.findUnique({
    where: { jobId_candidateId: { jobId, candidateId: viewer.user.id } },
    select: { id: true },
  });
  if (existing) {
    return (
      <div className="space-y-3">
        <p className="text-sm">You have already applied to this job.</p>
        <Button asChild variant="outline" className="w-full">
          <Link href={`/candidate/applications/${existing.id}`}>View your application</Link>
        </Button>
      </div>
    );
  }
  return <ApplyForm jobId={jobId} />;
}

export default async function JobPage({ params }: PageProps<"/jobs/[slug]">) {
  const { slug } = await params;
  const job = await getOpenJob(slug);
  if (!job) notFound();

  const facts = [
    job.manager.companyName,
    job.location,
    WORK_MODE_LABELS[job.workMode],
    EMPLOYMENT_TYPE_LABELS[job.employmentType],
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link href="/jobs">
          <ArrowLeft /> All jobs
        </Link>
      </Button>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <article className="min-w-0 space-y-6">
          <header className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight break-words">{job.title}</h1>
            <p className="text-muted-foreground">{facts.join(" · ")}</p>
            <p className="text-muted-foreground text-sm">
              Posted {formatDate(job.createdAt)}
              {job.minExperienceYears > 0 && ` · ${job.minExperienceYears}+ years experience`}
            </p>
          </header>

          <section aria-labelledby="about" className="space-y-2">
            <h2 id="about" className="text-lg font-semibold">
              About the role
            </h2>
            <p className="leading-relaxed break-words whitespace-pre-wrap">{job.description}</p>
          </section>

          {job.requiredSkills.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Required skills</h2>
              <SkillList skills={job.requiredSkills} label="Required skills" />
            </section>
          )}
          {job.niceToHaveSkills.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Nice to have</h2>
              <SkillList skills={job.niceToHaveSkills} label="Nice to have" />
            </section>
          )}
        </article>

        <aside id="apply" className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Apply for this job</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ApplySection jobId={job.id} slug={job.slug} />
            </CardContent>
          </Card>
          <Alert>
            <Info />
            <AlertTitle>This is a demo app</AlertTitle>
            <AlertDescription>
              Please upload a sample resume, not real personal data. Resumes are processed by
              Google&apos;s Gemini API.
            </AlertDescription>
          </Alert>
        </aside>
      </div>
    </div>
  );
}
