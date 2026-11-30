import "server-only";

import { toChatMessage, type ChatMessage } from "@/lib/messages";
import { prisma } from "@/lib/prisma";

const HISTORY_LIMIT = 200;

/** The latest messages, oldest first. Callers must check participation first. */
export async function loadMessages(conversationId: string): Promise<ChatMessage[]> {
  const rows = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    take: HISTORY_LIMIT,
  });
  return rows.reverse().map(toChatMessage);
}
