import "server-only";

import { displayName, isMasked } from "@/lib/blind";
import { prisma } from "@/lib/prisma";

export type Side = "MANAGER" | "CANDIDATE";

/**
 * Unread messages per conversation for one user: newer than their last-read time and
 * not caused by them (their own messages, or system notes about their own actions).
 */
export async function unreadCounts(userId: string): Promise<Map<string, number>> {
  const rows = await prisma.$queryRaw<{ conversation_id: string; unread: number }[]>`
    SELECT m.conversation_id, count(*)::int AS unread
    FROM messages m
    JOIN conversations c ON c.id = m.conversation_id
    WHERE (
        (c.manager_id = ${userId}::uuid
          AND (c.manager_last_read_at IS NULL OR m.created_at > c.manager_last_read_at))
        OR (c.candidate_id = ${userId}::uuid
          AND (c.candidate_last_read_at IS NULL OR m.created_at > c.candidate_last_read_at))
      )
      AND m.sender_id IS DISTINCT FROM ${userId}::uuid
      AND (m.meta ->> 'actorId') IS DISTINCT FROM ${userId}::text
    GROUP BY m.conversation_id
  `;
  return new Map(rows.map((row) => [row.conversation_id, row.unread]));
}

export async function unreadTotal(userId: string): Promise<number> {
  const counts = await unreadCounts(userId);
  return [...counts.values()].reduce((total, count) => total + count, 0);
}

export type ConversationSummary = {
  id: string;
  applicationId: string;
  title: string;
  subtitle: string;
  preview: string;
  lastMessageAt: Date | null;
  unread: number;
};

export async function listConversations(
  userId: string,
  side: Side,
  blind = false,
  /** Only conversations about this job (a recruiter looking at one posting). */
  jobId: string | null = null,
): Promise<ConversationSummary[]> {
  const [conversations, unread] = await Promise.all([
    prisma.conversation.findMany({
      where: {
        ...(side === "MANAGER" ? { managerId: userId } : { candidateId: userId }),
        ...(jobId ? { application: { jobId } } : {}),
      },
      orderBy: { lastMessageAt: { sort: "desc", nulls: "last" } },
      select: {
        id: true,
        applicationId: true,
        lastMessageAt: true,
        application: {
          select: {
            status: true,
            candidate: { select: { fullName: true } },
            job: { select: { title: true, manager: { select: { companyName: true } } } },
          },
        },
        messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true } },
      },
    }),
    unreadCounts(userId),
  ]);

  return conversations.map(({ id, applicationId, lastMessageAt, application, messages }) => {
    const manager = side === "MANAGER";
    // Message text can name its author, so blind review hides it too.
    const masked = manager && isMasked(blind, application.status);
    const identity = { id: applicationId, status: application.status };
    return {
      id,
      applicationId,
      lastMessageAt,
      title: manager
        ? displayName(blind, identity, application.candidate.fullName)
        : application.job.title,
      subtitle: manager
        ? application.job.title
        : (application.job.manager.companyName ?? "Hiring team"),
      preview: masked ? "Hidden until shortlisted" : (messages[0]?.body ?? "No messages yet"),
      unread: unread.get(id) ?? 0,
    };
  });
}
