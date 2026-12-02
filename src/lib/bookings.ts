import "server-only";

import {
  nextBookingState,
  usernameInLink,
  type BookingDetails,
  type BookingEvent,
  type BookingStatus,
} from "@/lib/cal-webhook";
import { logError } from "@/lib/log";
import { prisma } from "@/lib/prisma";

const INVITES_TO_CHECK = 25;

/**
 * The application a booking belongs to. A booking already seen leads straight to it.
 * Otherwise it is the candidate's most recent interview invite that came from the Cal.com
 * account the booking was made with, so a booking with someone else's calendar is
 * never attached to a candidate by mistake.
 */
export async function findApplicationForBooking(booking: BookingDetails): Promise<string | null> {
  const known = await prisma.interviewBooking.findUnique({
    where: { calUid: booking.uid },
    select: { applicationId: true },
  });
  if (known) return known.applicationId;

  // Conversations point at the candidate by id, so the email is turned into ids first.
  const candidates = await prisma.profile.findMany({
    where: {
      OR: booking.attendeeEmails.map((email) => ({
        email: { equals: email, mode: "insensitive" as const },
      })),
    },
    select: { id: true },
  });
  if (candidates.length === 0) return null;

  const invites = await prisma.message.findMany({
    where: {
      type: "INTERVIEW_INVITE",
      conversation: { candidateId: { in: candidates.map((candidate) => candidate.id) } },
    },
    orderBy: { createdAt: "desc" },
    take: INVITES_TO_CHECK,
    select: { meta: true, conversation: { select: { applicationId: true } } },
  });

  for (const invite of invites) {
    const link = (invite.meta as { calLink?: unknown } | null)?.calLink;
    if (usernameInLink(link) === booking.organizerUsername)
      return invite.conversation.applicationId;
  }
  return null;
}

const MESSAGES: Record<BookingStatus, string> = {
  BOOKED: "Interview booked.",
  RESCHEDULED: "Interview rescheduled.",
  CANCELLED: "Interview cancelled.",
};

async function apply(
  applicationId: string,
  booking: BookingDetails,
  status: BookingStatus,
  tellChat: boolean,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.interviewBooking.findUnique({
      where: { calUid: booking.uid },
      select: { status: true },
    });
    const next = nextBookingState(existing, {
      status,
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
    });
    if (next.action === "ignore") return;

    if (next.action === "create") {
      await tx.interviewBooking.create({
        data: {
          applicationId,
          calUid: booking.uid,
          startsAt: booking.startsAt,
          endsAt: booking.endsAt,
          status: next.status,
        },
      });
    } else {
      await tx.interviewBooking.update({
        where: { calUid: booking.uid },
        data: { status: next.status, startsAt: booking.startsAt, endsAt: booking.endsAt },
      });
    }

    // One note in the chat, so both sides see what happened. Only for the booking that
    // matters now, not for the old one a reschedule replaces.
    if (!tellChat) return;
    const conversation = await tx.conversation.findUnique({
      where: { applicationId },
      select: { id: true },
    });
    if (!conversation) return;
    const now = new Date();
    await tx.message.create({
      data: {
        conversationId: conversation.id,
        type: "SYSTEM",
        body: MESSAGES[next.status],
        meta: { booking: next.status },
        createdAt: now,
      },
    });
    await tx.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: now },
    });
  });
}

/** Records one booking event. Returns whether it belonged to an application. */
export async function recordBookingEvent(event: BookingEvent): Promise<boolean> {
  try {
    const applicationId = await findApplicationForBooking(event.booking);
    if (!applicationId) return false;

    if (event.kind === "rescheduled" && event.previousUid) {
      // The old time is closed first, so the "booked" note below is the only new one.
      await apply(
        applicationId,
        { ...event.booking, uid: event.previousUid },
        "RESCHEDULED",
        false,
      );
      await apply(applicationId, event.booking, "BOOKED", true);
    } else if (event.kind === "cancelled") {
      await apply(applicationId, event.booking, "CANCELLED", true);
    } else {
      await apply(applicationId, event.booking, "BOOKED", true);
    }
    return true;
  } catch (error) {
    logError("bookings.record", error);
    throw error;
  }
}
