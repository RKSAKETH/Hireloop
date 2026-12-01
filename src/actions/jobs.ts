"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { JobStatus } from "@/generated/prisma/enums";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { requireRoleForWrite } from "@/lib/auth";
import { assertManagerOwnsJob } from "@/lib/authz";
import { AppError } from "@/lib/errors";
import { ensureJobEmbedding, refreshJobEmbedding, rescoreJob } from "@/lib/job-scoring";
import { logError } from "@/lib/log";
import { prisma } from "@/lib/prisma";
import { jobSlug } from "@/lib/slug";
import { jobInputSchema, jobStatusSchema } from "@/lib/validation/job";
import { clearJobEmbedding } from "@/lib/vectors";

const ALLOWED_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  DRAFT: ["OPEN"],
  OPEN: ["CLOSED"],
  CLOSED: ["OPEN"],
};

const EMBEDDING_WARNING =
  "Saved. AI indexing is unavailable right now and will be retried automatically.";

// A failed embedding never blocks saving: processing an application creates it later.
async function tryEmbedJob(jobId: string, embed = ensureJobEmbedding): Promise<boolean> {
  try {
    await embed(jobId, Date.now() + 20_000);
    return true;
  } catch (error) {
    logError("job.embed", error, { jobId });
    return false;
  }
}

function revalidateJobs() {
  revalidatePath("/jobs", "layout");
  revalidatePath("/manager", "layout");
}

export async function createJob(
  input: unknown,
  publish: unknown,
): Promise<ActionResult<{ jobId: string }>> {
  return runAction("job.create", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    const data = jobInputSchema.parse(input);

    const job = await prisma.job.create({
      data: {
        ...data,
        managerId: user.id,
        slug: jobSlug(data.title),
        status: publish === true ? "OPEN" : "DRAFT",
      },
      select: { id: true },
    });

    // The AI indexing runs after the response, so publishing does not wait for it. If it
    // fails, processing the first application creates it.
    after(() => tryEmbedJob(job.id));
    revalidateJobs();
    return {
      ok: true,
      data: { jobId: job.id },
      message: publish === true ? "Job published" : "Draft saved",
    };
  });
}

export async function updateJob(jobId: string, input: unknown): Promise<ActionResult> {
  return runAction("job.update", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    await assertManagerOwnsJob(user.id, jobId);
    const data = jobInputSchema.parse(input);

    const before = await prisma.job.findUniqueOrThrow({
      where: { id: jobId },
      select: {
        title: true,
        description: true,
        requiredSkills: true,
        niceToHaveSkills: true,
        minExperienceYears: true,
      },
    });
    const textChanged =
      before.title !== data.title ||
      before.description !== data.description ||
      before.requiredSkills.join("\n") !== data.requiredSkills.join("\n") ||
      before.niceToHaveSkills.join("\n") !== data.niceToHaveSkills.join("\n");
    const scoringChanged = textChanged || before.minExperienceYears !== data.minExperienceYears;

    // Clear first: a stale embedding is worse than a missing one.
    if (textChanged) await clearJobEmbedding(jobId);
    await prisma.job.update({ where: { id: jobId }, data });

    // Always re-embed: a run that started before this edit may have just written the old one.
    const embedded = textChanged ? await tryEmbedJob(jobId, refreshJobEmbedding) : true;
    if (scoringChanged) after(() => rescoreJob(jobId));

    revalidateJobs();
    return { ok: true, data: undefined, message: embedded ? "Job saved" : EMBEDDING_WARNING };
  });
}

export async function setJobStatus(jobId: string, status: unknown): Promise<ActionResult> {
  return runAction("job.status", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    const job = await assertManagerOwnsJob(user.id, jobId);
    const next = jobStatusSchema.parse(status);
    if (!ALLOWED_TRANSITIONS[job.status].includes(next)) {
      throw new AppError("That status change is not allowed.");
    }

    await prisma.job.update({ where: { id: jobId }, data: { status: next } });
    if (next === "OPEN") after(() => tryEmbedJob(jobId));

    revalidateJobs();
    return {
      ok: true,
      data: undefined,
      message: next === "OPEN" ? "Job published" : "Job closed",
    };
  });
}
