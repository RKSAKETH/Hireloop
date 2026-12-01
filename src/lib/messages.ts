// Message shapes shared by the server and the chat component.

import { z } from "zod";
import { ApplicationStatus, MessageType } from "@/generated/prisma/enums";

export const MESSAGE_MAX = 2000;
export const INVITE_NOTE_MAX = 500;

const metaSchema = z
  .object({
    calLink: z.string().optional(),
    note: z.string().nullable().optional(),
    // Set on the system message that announces a status change.
    status: z.enum(ApplicationStatus).optional().catch(undefined),
  })
  .nullable()
  .catch(null);

export type ChatMessage = {
  id: string;
  senderId: string | null;
  type: MessageType;
  body: string;
  meta: z.infer<typeof metaSchema>;
  createdAt: string;
  /** Set only for messages that exist in this browser and not yet on the server. */
  delivery?: "sending" | "failed";
};

export function toChatMessage(row: {
  id: string;
  senderId: string | null;
  type: MessageType;
  body: string;
  meta: unknown;
  createdAt: Date;
}): ChatMessage {
  return {
    id: row.id,
    senderId: row.senderId,
    type: row.type,
    body: row.body,
    meta: metaSchema.parse(row.meta),
    createdAt: row.createdAt.toISOString(),
  };
}

// Realtime sends database column names.
const realtimeRowSchema = z.object({
  id: z.string(),
  sender_id: z.string().nullable(),
  type: z.enum(MessageType),
  body: z.string(),
  meta: z.unknown(),
  created_at: z.string(),
});

export function fromRealtimeRow(row: unknown): ChatMessage | null {
  const parsed = realtimeRowSchema.safeParse(row);
  if (!parsed.success) return null;
  const createdAt = new Date(parsed.data.created_at);
  if (Number.isNaN(createdAt.getTime())) return null;
  return toChatMessage({ ...parsed.data, senderId: parsed.data.sender_id, createdAt });
}

/**
 * Combines history, Realtime events and optimistic sends. Messages are de-duplicated
 * by id; a copy confirmed by the server always beats a local pending one.
 */
export function mergeMessages(...lists: ChatMessage[][]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const message of lists.flat()) {
    const existing = byId.get(message.id);
    if (existing && !existing.delivery && message.delivery) continue;
    byId.set(message.id, message);
  }
  return [...byId.values()].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}

/**
 * The application status as far as the browser knows it: the server's value, unless a
 * later status announcement has arrived since the page was rendered.
 */
export function liveStatus(
  server: { status: ApplicationStatus; changedAt: string | null },
  messages: ChatMessage[],
): ApplicationStatus {
  const latest = mergeMessages(messages).findLast(
    (message) => message.type === "SYSTEM" && message.meta?.status,
  );
  if (!latest?.meta?.status) return server.status;
  return !server.changedAt || latest.createdAt > server.changedAt
    ? latest.meta.status
    : server.status;
}

export const sendMessageSchema = z.object({
  conversationId: z.uuid(),
  // Chosen by the client so a retry or a Realtime echo is recognised as the same message.
  id: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Write a message first")
    .max(MESSAGE_MAX, `Messages can be at most ${MESSAGE_MAX} characters`),
});

export const inviteSchema = z.object({
  conversationId: z.uuid(),
  note: z
    .string()
    .trim()
    .max(INVITE_NOTE_MAX, `The note can be at most ${INVITE_NOTE_MAX} characters`)
    .default("")
    .transform((value) => value || null),
});
