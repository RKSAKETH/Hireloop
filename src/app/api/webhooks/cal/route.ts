import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { signatureMatches, parseBookingEvent } from "@/lib/cal-webhook";
import { recordBookingEvent } from "@/lib/bookings";
import { serverEnv } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

// A booking message is a few kilobytes; anything far larger is not one.
const MAX_BODY_BYTES = 200 * 1024;

/**
 * Receives Cal.com's booking notifications. The message must carry a valid signature made
 * with CAL_WEBHOOK_SECRET; anything else, or any request while no secret is set, gets the
 * same "not found" as a route that does not exist.
 */
export async function POST(request: Request) {
  const secret = serverEnv().CAL_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // The signature covers the exact bytes sent, so the body is read as text first.
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!signatureMatches(raw, request.headers.get("x-cal-signature-256"), secret)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ received: true, ignored: true });
  }

  // Test pings and events this app does not use are acknowledged, so Cal.com is satisfied.
  const event = parseBookingEvent(body);
  if (!event) return NextResponse.json({ received: true, ignored: true });

  try {
    const matched = await recordBookingEvent(event);
    if (matched) {
      revalidatePath("/manager", "layout");
      revalidatePath("/candidate", "layout");
    }
    return NextResponse.json({ received: true, matched });
  } catch {
    // A failure asks Cal.com to deliver the message again.
    return NextResponse.json({ error: "Could not record the booking." }, { status: 500 });
  }
}
