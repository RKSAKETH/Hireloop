import "server-only";

import { embedText } from "@/lib/ai/embed";
import { buildResumeEmbeddingText } from "@/lib/ai/embedding-text";
import { explainFit } from "@/lib/ai/explain";
import { extractProfile, UnreadableResumeError } from "@/lib/ai/extract";
import { AiTimeoutError } from "@/lib/ai/errors";
import { errorStatus } from "@/lib/ai/retry";
import { ensureJobEmbedding } from "@/lib/job-scoring";
import { MAX_PROCESSING_ATTEMPTS, STALE_PROCESSING_MS } from "@/lib/limits";
import { logError } from "@/lib/log";
import { notifyNewApplicant } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { rankCandidate } from "@/lib/ranking";
import { downloadResume } from "@/lib/storage";
import { applicationSimilarity, setApplicationEmbedding } from "@/lib/vectors";

// Leaves a margin under the 60 second function limit to record the outcome.
const TIME_BUDGET_MS = 52_000;

/** A failure whose message is safe and useful to show to the manager. */
class ProcessingFailure extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProcessingFailure";
  }
}

/** Never exposes provider messages, which can echo document content. */
function failureMessage(error: unknown): string {
  if (error instanceof ProcessingFailure) return error.message;
  if (error instanceof UnreadableResumeError) {
    return "We could not read any text in this PDF.";
  }
  if (error instanceof AiTimeoutError) return "Processing took too long. Try again.";
  const status = errorStatus(error);
  if (status === 429) return "The AI service is rate limited. Try again in a few minutes.";
  if (status !== undefined && status >= 500) {
    return "The AI service is temporarily unavailable. Try again later.";
  }
  return "Processing failed. Try again.";
}

/**
 * Atomically takes ownership of one run. Returns the attempt number, or null if the
 * application is already processed, being processed, or out of attempts.
 */
export async function claimApplication(applicationId: string): Promise<number | null> {
  const staleBefore = new Date(Date.now() - STALE_PROCESSING_MS);
  const claimed = await prisma.application.updateManyAndReturn({
    where: {
      id: applicationId,
      processingAttempts: { lt: MAX_PROCESSING_ATTEMPTS },
      OR: [
        { processingStatus: { in: ["PENDING", "FAILED"] } },
        { processingStatus: "PROCESSING", updatedAt: { lt: staleBefore } },
      ],
    },
    data: {
      processingStatus: "PROCESSING",
      processingAttempts: { increment: 1 },
      processingError: null,
    },
    select: { processingAttempts: true },
  });
  return claimed[0]?.processingAttempts ?? null;
}

/** Extract, embed, score and explain one claimed application. */
export async function runProcessing(applicationId: string, attempt: number): Promise<void> {
  const deadline = Date.now() + TIME_BUDGET_MS;
  // Writes only land if no newer run has taken over in the meantime.
  const thisRun = {
    id: applicationId,
    processingStatus: "PROCESSING" as const,
    processingAttempts: attempt,
  };

  try {
    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      select: {
        resumePath: true,
        jobId: true,
        job: {
          select: {
            title: true,
            description: true,
            requiredSkills: true,
            niceToHaveSkills: true,
            minExperienceYears: true,
          },
        },
      },
    });
    if (!application) return; // the candidate deleted their data
    const { job, jobId } = application;

    const bytes = await downloadResume(application.resumePath);
    const { profile, suspicious } = await extractProfile(bytes, deadline);
    if (!profile.isLikelyResume) {
      throw new ProcessingFailure("This file does not look like a resume.");
    }

    const embeddingText = buildResumeEmbeddingText(profile);
    if (!embeddingText) {
      throw new ProcessingFailure("No skills or experience could be found in this resume.");
    }
    const vector = await embedText(embeddingText, "RETRIEVAL_DOCUMENT", deadline);
    await setApplicationEmbedding(applicationId, vector);

    await ensureJobEmbedding(jobId, deadline);
    const cosineSimilarity = await applicationSimilarity(applicationId);
    if (cosineSimilarity === null) throw new Error("Similarity could not be computed");

    const scores = rankCandidate({
      cosineSimilarity,
      requiredSkills: job.requiredSkills,
      niceToHaveSkills: job.niceToHaveSkills,
      minExperienceYears: job.minExperienceYears,
      candidateSkills: profile.skills,
      candidateExperienceYears: profile.totalExperienceYears,
    });

    const explanation = await explainFit(job, profile, deadline);

    const { count } = await prisma.application.updateMany({
      where: thisRun,
      data: {
        ...scores,
        ...explanation,
        parsedProfile: profile,
        suspiciousContent: suspicious,
        processingStatus: "READY",
        processingError: null,
      },
    });
    if (count === 1) await notifyNewApplicant(applicationId);
  } catch (error) {
    logError("processing", error, { applicationId, attempt });
    await prisma.application
      .updateMany({
        where: thisRun,
        data: { processingStatus: "FAILED", processingError: failureMessage(error) },
      })
      .catch((writeError: unknown) => logError("processing.fail", writeError, { applicationId }));
  }
}

/** Idempotent: calling it again for a finished or running application does nothing. */
export async function processApplication(applicationId: string): Promise<void> {
  const attempt = await claimApplication(applicationId);
  if (attempt !== null) await runProcessing(applicationId, attempt);
}
