import { Briefcase, MapPin, Search, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/shared/native-select";
import { PageHeader } from "@/components/shared/page-header";
import { SkillList } from "@/components/shared/skill-chips";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Prisma } from "@/generated/prisma/client";
import { publicJobSelect } from "@/lib/dto";
import { EMPLOYMENT_TYPE_LABELS, formatDate, WORK_MODE_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { jobSearchSchema, PAGE_SIZE } from "@/lib/validation/job";

export const metadata: Metadata = { title: "Open jobs" };

export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const raw = await searchParams;
  const { q, mode, type, page } = jobSearchSchema.parse({
    q: raw.q ?? "",
    mode: raw.mode || undefined,
    type: raw.type || undefined,
    page: raw.page ?? 1,
  });

  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.JobWhereInput = {
    status: "OPEN",
    ...(mode ? { workMode: mode } : {}),
    ...(type ? { employmentType: type } : {}),
    ...(q
      ? {
          OR: [
            { title: contains },
            { description: contains },
            { location: contains },
            { manager: { companyName: contains } },
          ],
        }
      : {}),
  };

  const [total, jobs] = await Promise.all([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      select: publicJobSelect,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const pageHref = (target: number) => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (mode) query.set("mode", mode);
    if (type) query.set("type", type);
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `/jobs?${text}` : "/jobs";
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader
        title="Open jobs"
        description={`${total} ${total === 1 ? "role" : "roles"} open right now`}
      />

      <form
        method="get"
        action="/jobs"
        role="search"
        className="mb-6 grid gap-2 sm:grid-cols-[1fr_10rem_10rem_auto]"
      >
        <Input
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          placeholder="Search title, company or location"
          aria-label="Search jobs"
        />
        <NativeSelect name="mode" defaultValue={mode ?? ""} aria-label="Work mode">
          <option value="">Any work mode</option>
          {Object.entries(WORK_MODE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect name="type" defaultValue={type ?? ""} aria-label="Employment type">
          <option value="">Any type</option>
          {Object.entries(EMPLOYMENT_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit">
          <Search /> Search
        </Button>
      </form>

      {jobs.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No matching jobs"
          description="Try a different search or clear the filters."
          action={
            <Button asChild variant="outline">
              <Link href="/jobs">Clear filters</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Card className="hover:border-primary/50 relative transition-colors">
                <CardContent className="space-y-2">
                  <h2 className="text-lg font-semibold">
                    {/* The stretched link makes the whole card clickable. */}
                    <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0">
                      {job.title}
                    </Link>
                  </h2>
                  <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="flex items-center gap-1">
                      <Briefcase className="size-4" aria-hidden />
                      {job.manager.companyName}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="size-4" aria-hidden />
                      {[job.location, WORK_MODE_LABELS[job.workMode]].filter(Boolean).join(" · ")}
                    </span>
                    <span>{EMPLOYMENT_TYPE_LABELS[job.employmentType]}</span>
                    <span>Posted {formatDate(job.createdAt)}</span>
                  </p>
                  <SkillList skills={job.requiredSkills} label="Required skills" />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-3">
          {page > 1 ? (
            <Button asChild variant="outline">
              <Link href={pageHref(page - 1)}>Previous</Link>
            </Button>
          ) : (
            <Button variant="outline" disabled>
              Previous
            </Button>
          )}
          <span className="text-muted-foreground text-sm">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Button asChild variant="outline">
              <Link href={pageHref(page + 1)}>Next</Link>
            </Button>
          ) : (
            <Button variant="outline" disabled>
              Next
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
