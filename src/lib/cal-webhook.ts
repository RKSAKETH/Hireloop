import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { parseCalLink } from "@/lib/cal";

// What Cal.com sends when someone books, reschedules or cancels. Only the fields used
// here are read, and everything is checked before it touches the database.

/** True when `signature` is the HMAC-SHA256 (hex) of the raw body made with the secret. */
export function signatureMatches(rawBody: string, signature: string | null, secret: string) {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  // Not hex of the right length means it cannot be a match, and must not throw.
  if (!/^[0-9a-f]{64}$/i.test(signature.trim())) return false;
  return timingSafeEqual(expected, Buffer.from(signature.trim(), "hex"));
}

const person = z.object({ email: z.string().min(3), name: z.string().optional() });

const bookingPayload = z.object({
  uid: z.string().min(1).max(200),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  rescheduleUid: z.string().min(1).max(200).nullish(),
  organizer: z.object({ username: z.string().min(1).max(100) }),
  attendees: z.array(person).min(1).max(20),
});

const envelope = z.object({ triggerEvent: z.string(), payload: z.unknown() });

export type BookingEvent =
  | { kind: "created"; booking: BookingDetails }
  | { kind: "rescheduled"; booking: BookingDetails; previousUid: string | null }
  | { kind: "cancelled"; booking: BookingDetails };

export type BookingDetails = {
  uid: string;
  startsAt: Date;
  endsAt: Date;
  organizerUsername: string;
  attendeeEmails: string[];
};

/** The booking event in a message, or null for anything this app does not act on. */
export function parseBookingEvent(body: unknown): BookingEvent | null {
  const outer = envelope.safeParse(body);
  if (!outer.success) return null;
  const kind = {
    BOOKING_CREATED: "created",
    BOOKING_RESCHEDULED: "rescheduled",
    BOOKING_CANCELLED: "cancelled",
  }[outer.data.triggerEvent];
  if (!kind) return null;

  const parsed = bookingPayload.safeParse(outer.data.payload);
  if (!parsed.success) return null;
  const { uid, startTime, endTime, rescheduleUid, organizer, attendees } = parsed.data;
  const booking: BookingDetails = {
    uid,
    startsAt: startTime,
    endsAt: endTime,
    organizerUsername: organizer.username.toLowerCase(),
    attendeeEmails: attendees.map((attendee) => attendee.email.trim().toLowerCase()),
  };
  if (kind === "rescheduled") return { kind, booking, previousUid: rescheduleUid ?? null };
  return { kind, booking } as BookingEvent;
}

/** The Cal.com username in a saved booking link: "https://cal.com/ada/30min" gives "ada". */
export function usernameInLink(link: unknown): string | null {
  const parsed = parseCalLink(link);
  const first = parsed?.path.split("/")[0];
  return first ? first.toLowerCase() : null;
}

export type BookingStatus = "BOOKED" | "RESCHEDULED" | "CANCELLED";

/**
 * What to do with one booking given what is already stored. Messages can arrive twice or
 * out of order, so a finished booking is never reopened by a late "created".
 */
export function nextBookingState(
  existing: { status: BookingStatus } | null,
  incoming: { status: BookingStatus; startsAt: Date; endsAt: Date },
): { action: "create" | "update" | "ignore"; status: BookingStatus } {
  if (!existing) return { action: "create", status: incoming.status };
  if (existing.status !== "BOOKED") return { action: "ignore", status: existing.status };
  return { action: "update", status: incoming.status };
}
