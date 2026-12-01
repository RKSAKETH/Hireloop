import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { toChatMessage, type ChatMessage } from "@/lib/messages";
import { prisma } from "@/lib/prisma";

const HISTORY_LIMIT = 200;

async function latestMessages(where: Prisma.MessageWhereInput): Promise<ChatMessage[]> {
  const rows = await prisma.message.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: HISTORY_LIMIT,
  });
  return rows.reverse().map(toChatMessage);
}

/** The latest messages, oldest first. Callers must check participation first. */
export function loadMessages(conversationId: string): Promise<ChatMessage[]> {
  return latestMessages({ conversationId });
}

/** The same, looked up by application so it can run alongside the application query. */
export function loadApplicationMessages(applicationId: string): Promise<ChatMessage[]> {
  return latestMessages({ conversation: { applicationId } });
}
