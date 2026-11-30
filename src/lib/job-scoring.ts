import "server-only";

import { embedText } from "@/lib/ai/embed";
import { buildJobEmbeddingText } from "@/lib/ai/embedding-text";
import { parsedProfileSchema } from "@/lib/ai/schemas";
import { logError } from "@/lib/log";
import { prisma } from "@/lib/prisma";
import { rankCandidate } from "@/lib/ranking";
import { jobHasEmbedding, setJobEmbedding, similaritiesForJob } from "@/lib/vectors";

/** Embeds the job's current text, replacing any earlier embedding. */
export async function refreshJobEmbedding(jobId: string, deadline?: number): Promise<void> {
  const job = await prisma.job.findUniqueOrThrow({
    where: { id: jobId },
    select: { title: true, description: true, requiredSkills: true, niceToHaveSkills: true },
  });
  const vector = await embedText(buildJobEmbeddingText(job), "RETRIEVAL_QUERY", deadline);
  await setJobEmbedding(jobId, vector);
}

/** Embeds the job only if it has no embedding yet. Throws if the AI call fails. */
export async function ensureJobEmbedding(jobId: string, deadline?: number): Promise<void> {
  if (!(await jobHasEmbedding(jobId))) await refreshJobEmbedding(jobId, deadline);
}

/**
 * Recomputes the scores of already-processed applicants after a job's requirements
 * change. No resume is sent to the AI again: skills and experience come from the stored
 * profile and similarity from the stored embeddings.
 */
export async function rescoreJob(jobId: string): Promise<void> {
  try {
    await ensureJobEmbedding(jobId);
    const [job, applications, similarities] = await Promise.all([
      prisma.job.findUniqueOrThrow({
        where: { id: jobId },
        select: { requiredSkills: true, niceToHaveSkills: true, minExperienceYears: true },
      }),
      prisma.application.findMany({
        where: { jobId, processingStatus: "READY" },
        select: { id: true, parsedProfile: true },
      }),
      similaritiesForJob(jobId),
    ]);

    for (const application of applications) {
      const profile = parsedProfileSchema.safeParse(application.parsedProfile);
      const cosineSimilarity = similarities.get(application.id);
      if (!profile.success || cosineSimilarity === undefined) continue;

      await prisma.application.update({
        where: { id: application.id },
        data: rankCandidate({
          cosineSimilarity,
          requiredSkills: job.requiredSkills,
          niceToHaveSkills: job.niceToHaveSkills,
          minExperienceYears: job.minExperienceYears,
          candidateSkills: profile.data.skills,
          candidateExperienceYears: profile.data.totalExperienceYears,
        }),
      });
    }
  } catch (error) {
    // Old scores stay in place; saving the job again retries.
    logError("job.rescore", error, { jobId });
  }
}
