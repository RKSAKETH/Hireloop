import type { BookingStatus } from "@/lib/cal-webhook";

export type BookingRow = { startsAt: Date; endsAt: Date; status: BookingStatus };

export type CurrentInterview =
  { state: "booked"; startsAt: Date; endsAt: Date } | { state: "cancelled" } | null;

/**
 * What to show for an application: its booked interview (the next one coming, or the
 * latest if all have passed), else that the last one was cancelled, else nothing.
 */
export function currentInterview(
  bookings: readonly BookingRow[],
  now: Date = new Date(),
): CurrentInterview {
  const booked = bookings.filter((booking) => booking.status === "BOOKED");
  if (booked.length > 0) {
    const upcoming = booked
      .filter((booking) => booking.endsAt.getTime() >= now.getTime())
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    const chosen =
      upcoming[0] ?? [...booked].sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())[0]!;
    return { state: "booked", startsAt: chosen.startsAt, endsAt: chosen.endsAt };
  }
  return bookings.some((booking) => booking.status === "CANCELLED") ? { state: "cancelled" } : null;
}
