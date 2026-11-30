import "server-only";

import { appUrl, sendEmail } from "@/lib/email";
import {
  inviteEmail,
  newApplicantEmail,
  newMessageEmail,
  statusChangeEmail,
} from "@/lib/email-templates";
import { logError } from "@/lib/log";
import { prisma } from "@/lib/prisma";

// Every function here is meant to run inside after() or be awaited. None of them
// throw: a failed notification must never undo or block the user's action.

export const MESSAGE_EMAIL_THROTTLE_MS = 10 * 60 * 1000;

type Recipient = "MANAGER" | "CANDIDATE";

async function safely(scope: string, task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (error) {
    logError(scope, error);
  }
}

function applicationPath(recipient: Recipient, applicationId: string): string {
  return recipient === "MANAGER"
    ? `/manager/applications/${applicationId}`
    : `/candidate/applications/${applicationId}`;
}

async function loadContacts(applicationId: string) {
  return prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      candidate: { select: { email: true } },
      job: { select: { title: true, manager: { select: { email: true } } } },
      conversation: { select: { id: true } },
    },
  });
}

export function notifyNewApplicant(applicationId: string): Promise<void> {
  return safely("notify.newApplicant", async () => {
    const application = await loadContacts(applicationId);
    if (!application) return;
    await sendEmail(
      application.job.manager.email,
      newApplicantEmail({
        jobTitle: application.job.title,
        url: appUrl(applicationPath("MANAGER", applicationId)),
      }),
    );
  });
}

export function notifyStatusChange(applicationId: string): Promise<void> {
  return safely("notify.status", async () => {
    const application = await loadContacts(applicationId);
    if (!application) return;
    await sendEmail(
      application.candidate.email,
      statusChangeEmail({
        jobTitle: application.job.title,
        url: appUrl(applicationPath("CANDIDATE", applicationId)),
      }),
    );
  });
}

/**
 * Marks the recipient as notified, but only if the last message email is old enough.
 * The single conditional UPDATE means two simultaneous messages send one email.
 */
async function claimMessageNotification(conversationId: string, recipient: Recipient) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - MESSAGE_EMAIL_THROTTLE_MS);
  const column = recipient === "MANAGER" ? "managerNotifiedAt" : "candidateNotifiedAt";
  const { count } = await prisma.conversation.updateMany({
    where: { id: conversationId, OR: [{ [column]: null }, { [column]: { lt: cutoff } }] },
    data: { [column]: now },
  });
  return count === 1;
}

export function notifyNewMessage(applicationId: string, recipient: Recipient): Promise<void> {
  return safely("notify.message", async () => {
    const application = await loadContacts(applicationId);
    if (!application?.conversation) return;
    if (!(await claimMessageNotification(application.conversation.id, recipient))) return;

    const to =
      recipient === "MANAGER" ? application.job.manager.email : application.candidate.email;
    await sendEmail(
      to,
      newMessageEmail({
        jobTitle: application.job.title,
        url: appUrl(applicationPath(recipient, applicationId)),
      }),
    );
  });
}

export function notifyInvite(applicationId: string): Promise<void> {
  return safely("notify.invite", async () => {
    const application = await loadContacts(applicationId);
    if (!application?.conversation) return;
    // An invite is always emailed; it also restarts the message-email throttle.
    await prisma.conversation.update({
      where: { id: application.conversation.id },
      data: { candidateNotifiedAt: new Date() },
    });
    await sendEmail(
      application.candidate.email,
      inviteEmail({
        jobTitle: application.job.title,
        url: appUrl(applicationPath("CANDIDATE", applicationId)),
      }),
    );
  });
}
