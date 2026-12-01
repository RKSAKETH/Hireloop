"use server";

import { after } from "next/server";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import {
  requireProfile,
  requireProfileForWrite,
  requireRoleForWrite,
  requireUser,
} from "@/lib/auth";
import { assertConversationParticipant } from "@/lib/authz";
import { parseCalLink } from "@/lib/cal";
import { loadMessages } from "@/lib/chat-data";
import { AppError } from "@/lib/errors";
import { inviteSchema, sendMessageSchema, toChatMessage, type ChatMessage } from "@/lib/messages";
import { notifyInvite, notifyNewMessage } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { assertMessageRate, lockKey } from "@/lib/rate-limit";

const WITHDRAWN = "This application was withdrawn, so the conversation is closed.";

export async function sendMessage(input: unknown): Promise<ActionResult<ChatMessage>> {
  return runAction("chat.send", async () => {
    const user = await requireUser();
    const { conversationId, id, body } = sendMessageSchema.parse(input);
    // Independent checks, run together so the sender waits for the slowest one only.
    const [, conversation] = await Promise.all([
      requireProfileForWrite(),
      assertConversationParticipant(user.id, conversationId),
    ]);
    if (conversation.application.status === "WITHDRAWN") throw new AppError(WITHDRAWN, 409);

    const { message, isNew } = await prisma.$transaction(async (tx) => {
      await lockKey(tx, `message:${user.id}`);

      // A retry of a message that already arrived returns it instead of failing.
      const existing = await tx.message.findUnique({ where: { id } });
      if (existing) {
        if (existing.conversationId !== conversationId || existing.senderId !== user.id) {
          throw new AppError("This message could not be sent.", 409);
        }
        return { message: existing, isNew: false };
      }

      // Anti-spam: the manager opens the conversation.
      if (conversation.side === "CANDIDATE") {
        const opened = await tx.message.findFirst({
          where: { conversationId, senderId: conversation.managerId },
          select: { id: true },
        });
        if (!opened) {
          throw new AppError("You can reply once the hiring manager has messaged you.", 403);
        }
      }
      await assertMessageRate(tx, user.id);

      const now = new Date();
      const created = await tx.message.create({
        data: { id, conversationId, senderId: user.id, body, createdAt: now },
      });
      await tx.conversation.update({
        where: { id: conversationId },
        data: {
          lastMessageAt: now,
          ...(conversation.side === "MANAGER"
            ? { managerLastReadAt: now }
            : { candidateLastReadAt: now }),
        },
      });
      return { message: created, isNew: true };
    });

    if (isNew) {
      const recipient = conversation.side === "MANAGER" ? "CANDIDATE" : "MANAGER";
      after(() => notifyNewMessage(conversation.applicationId, recipient));
    }
    return { ok: true, data: toChatMessage(message) };
  });
}

export async function sendInterviewInvite(input: unknown): Promise<ActionResult<ChatMessage>> {
  return runAction("chat.invite", async () => {
    const user = await requireUser();
    const { conversationId, note } = inviteSchema.parse(input);
    const [{ profile }, conversation] = await Promise.all([
      requireRoleForWrite("MANAGER"),
      assertConversationParticipant(user.id, conversationId),
    ]);
    if (conversation.application.status === "WITHDRAWN") throw new AppError(WITHDRAWN, 409);

    // Validated again at send time, not only when it was saved.
    const link = parseCalLink(profile.calLink);
    if (!link) throw new AppError("Add a valid Cal.com link in Settings first.");

    const message = await prisma.$transaction(async (tx) => {
      await lockKey(tx, `message:${user.id}`);
      await assertMessageRate(tx, user.id);
      const now = new Date();
      const created = await tx.message.create({
        data: {
          conversationId,
          senderId: user.id,
          type: "INTERVIEW_INVITE",
          body: "Interview invitation",
          meta: { calLink: link.url, note },
          createdAt: now,
        },
      });
      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: now, managerLastReadAt: now },
      });
      return created;
    });

    after(() => notifyInvite(conversation.applicationId));
    return { ok: true, data: toChatMessage(message), message: "Invite sent" };
  });
}

/** History, used to fill any gap after the Realtime connection (re)connects. */
export async function fetchMessages(conversationId: string): Promise<ActionResult<ChatMessage[]>> {
  return runAction("chat.fetch", async () => {
    const { user } = await requireProfile();
    await assertConversationParticipant(user.id, conversationId);
    return { ok: true, data: await loadMessages(conversationId) };
  });
}

/** `changed` tells the browser to update its unread badge. */
export async function markConversationRead(
  conversationId: string,
): Promise<ActionResult<{ changed: boolean }>> {
  return runAction("chat.read", async () => {
    const { user } = await requireProfileForWrite();
    const { side } = await assertConversationParticipant(user.id, conversationId);
    const column = side === "MANAGER" ? "managerLastReadAt" : "candidateLastReadAt";

    const conversation = await prisma.conversation.findUniqueOrThrow({
      where: { id: conversationId },
      select: { managerLastReadAt: true, candidateLastReadAt: true, lastMessageAt: true },
    });
    const readAt = conversation[column];
    const { lastMessageAt } = conversation;

    // Writing only when something was actually unread.
    const changed = Boolean(lastMessageAt && (!readAt || readAt < lastMessageAt));
    if (changed) {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { [column]: new Date() },
      });
    }
    return { ok: true, data: { changed } };
  });
}
