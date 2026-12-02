import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { SCOPE_COOKIE, pickScope, type ScopeJob } from "@/lib/scope";

/** The recruiter's jobs and the one they are focused on, if any. */
export const getJobScope = cache(async (managerId: string) => {
  const [jobs, store] = await Promise.all([
    prisma.job.findMany({
      where: { managerId },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, status: true },
    }),
    cookies(),
  ]);
  const selected = pickScope<ScopeJob>(jobs, store.get(SCOPE_COOKIE)?.value);
  return { jobs: jobs as ScopeJob[], selected };
});
