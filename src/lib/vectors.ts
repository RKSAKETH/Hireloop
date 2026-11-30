import "server-only";

import type { ApplicationStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

// Prisma cannot read or write pgvector columns, so these queries are raw SQL. Every
// value goes through a tagged template, which sends it as a bound parameter.

function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(",")}]`;
}

export async function setJobEmbedding(jobId: string, vector: number[]): Promise<void> {
  await prisma.$executeRaw`
    UPDATE jobs SET embedding = ${toVectorLiteral(vector)}::vector WHERE id = ${jobId}::uuid
  `;
}

export async function clearJobEmbedding(jobId: string): Promise<void> {
  await prisma.$executeRaw`UPDATE jobs SET embedding = NULL WHERE id = ${jobId}::uuid`;
}

export async function jobHasEmbedding(jobId: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ present: boolean }[]>`
    SELECT embedding IS NOT NULL AS present FROM jobs WHERE id = ${jobId}::uuid
  `;
  return rows[0]?.present ?? false;
}

export async function setApplicationEmbedding(
  applicationId: string,
  vector: number[],
): Promise<void> {
  await prisma.$executeRaw`
    UPDATE applications SET embedding = ${toVectorLiteral(vector)}::vector
    WHERE id = ${applicationId}::uuid
  `;
}

/** Cosine similarity (1 - cosine distance) of every embedded application to its job. */
export async function similaritiesForJob(jobId: string): Promise<Map<string, number>> {
  const rows = await prisma.$queryRaw<{ id: string; similarity: number }[]>`
    SELECT a.id, 1 - (a.embedding <=> j.embedding) AS similarity
    FROM applications a
    JOIN jobs j ON j.id = a.job_id
    WHERE j.id = ${jobId}::uuid AND a.embedding IS NOT NULL AND j.embedding IS NOT NULL
  `;
  return new Map(rows.map((row) => [row.id, row.similarity]));
}

export async function applicationSimilarity(applicationId: string): Promise<number | null> {
  const rows = await prisma.$queryRaw<{ similarity: number | null }[]>`
    SELECT 1 - (a.embedding <=> j.embedding) AS similarity
    FROM applications a
    JOIN jobs j ON j.id = a.job_id
    WHERE a.id = ${applicationId}::uuid
  `;
  return rows[0]?.similarity ?? null;
}

export type TalentMatch = {
  applicationId: string;
  candidateName: string;
  headline: string | null;
  jobTitle: string;
  status: ApplicationStatus;
  similarity: number;
};

/**
 * Nearest applications to a query vector. The manager filter is part of the SQL, so
 * results can never include applicants to another manager's jobs.
 */
export async function searchApplications(
  managerId: string,
  queryVector: number[],
  limit = 20,
): Promise<TalentMatch[]> {
  const vector = toVectorLiteral(queryVector);
  return prisma.$queryRaw<TalentMatch[]>`
    SELECT a.id AS "applicationId",
           p.full_name AS "candidateName",
           p.headline,
           j.title AS "jobTitle",
           a.status::text AS status,
           1 - (a.embedding <=> ${vector}::vector) AS similarity
    FROM applications a
    JOIN jobs j ON j.id = a.job_id
    JOIN profiles p ON p.id = a.candidate_id
    WHERE j.manager_id = ${managerId}::uuid
      AND a.embedding IS NOT NULL
      AND a.processing_status = 'READY'
      AND a.status <> 'WITHDRAWN'
    ORDER BY a.embedding <=> ${vector}::vector
    LIMIT ${limit}
  `;
}
