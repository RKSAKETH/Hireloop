import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  nextBookingState,
  parseBookingEvent,
  signatureMatches,
  usernameInLink,
} from "@/lib/cal-webhook";
import { currentInterview } from "@/lib/interview";

const SECRET = "test-webhook-secret-0123456789";
const sign = (body: string, secret = SECRET) =>
  createHmac("sha256", secret).update(body).digest("hex");

describe("signature", () => {
  const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED" });

  it("accepts the signature made with the secret", () => {
    expect(signatureMatches(body, sign(body), SECRET)).toBe(true);
    expect(signatureMatches(body, ` ${sign(body).toUpperCase()} `, SECRET)).toBe(true);
  });

  it("refuses anything else", () => {
    expect(signatureMatches(body, sign(body, "another-secret-0123456789"), SECRET)).toBe(false);
    expect(signatureMatches(`${body} `, sign(body), SECRET)).toBe(false);
    expect(signatureMatches(body, null, SECRET)).toBe(false);
    expect(signatureMatches(body, "no-secret-provided", SECRET)).toBe(false);
    expect(signatureMatches(body, "abcd", SECRET)).toBe(false);
    expect(signatureMatches(body, "", SECRET)).toBe(false);
  });
});

const created = {
  triggerEvent: "BOOKING_CREATED",
  payload: {
    uid: "uid-1",
    startTime: "2026-12-09T15:00:00.000Z",
    endTime: "2026-12-09T15:30:00.000Z",
    organizer: { username: "Ada", email: "ada@example.com" },
    attendees: [{ name: "Sam", email: "Sam@Example.com" }],
  },
};

describe("parseBookingEvent", () => {
  it("reads a new booking, with names and emails made comparable", () => {
    const event = parseBookingEvent(created);
    expect(event?.kind).toBe("created");
    expect(event?.booking).toMatchObject({
      uid: "uid-1",
      organizerUsername: "ada",
      attendeeEmails: ["sam@example.com"],
    });
    expect(event?.booking.startsAt.toISOString()).toBe("2026-12-09T15:00:00.000Z");
  });

  it("reads a reschedule with the booking it replaces", () => {
    const event = parseBookingEvent({
      triggerEvent: "BOOKING_RESCHEDULED",
      payload: { ...created.payload, uid: "uid-2", rescheduleUid: "uid-1" },
    });
    expect(event).toMatchObject({ kind: "rescheduled", previousUid: "uid-1" });
  });

  it("reads a cancellation", () => {
    expect(parseBookingEvent({ ...created, triggerEvent: "BOOKING_CANCELLED" })?.kind).toBe(
      "cancelled",
    );
  });

  it.each([
    ["an event it does not use", { ...created, triggerEvent: "PING" }],
    ["a missing booking id", { ...created, payload: { ...created.payload, uid: "" } }],
    ["no attendees", { ...created, payload: { ...created.payload, attendees: [] } }],
    ["no organizer", { ...created, payload: { ...created.payload, organizer: {} } }],
    ["a bad time", { ...created, payload: { ...created.payload, startTime: "soon" } }],
    ["text", "hello"],
    ["nothing", null],
  ])("ignores %s", (_name, body) => {
    expect(parseBookingEvent(body)).toBeNull();
  });
});

describe("usernameInLink", () => {
  it("takes the account name from a saved booking link", () => {
    expect(usernameInLink("https://cal.com/Ada/30min")).toBe("ada");
    expect(usernameInLink("https://www.cal.com/ada")).toBe("ada");
  });

  it("gives nothing for links this app would not use", () => {
    expect(usernameInLink("https://evil.com/ada")).toBeNull();
    expect(usernameInLink(undefined)).toBeNull();
  });
});

describe("nextBookingState", () => {
  const times = { startsAt: new Date(), endsAt: new Date() };

  it("stores a booking it has not seen", () => {
    expect(nextBookingState(null, { status: "BOOKED", ...times })).toEqual({
      action: "create",
      status: "BOOKED",
    });
    // A cancellation can arrive before the booking it cancels.
    expect(nextBookingState(null, { status: "CANCELLED", ...times }).action).toBe("create");
  });

  it("updates a booking that is still open", () => {
    expect(nextBookingState({ status: "BOOKED" }, { status: "CANCELLED", ...times })).toEqual({
      action: "update",
      status: "CANCELLED",
    });
  });

  it("never reopens a finished booking, such as when a message arrives twice", () => {
    for (const status of ["CANCELLED", "RESCHEDULED"] as const) {
      expect(nextBookingState({ status }, { status: "BOOKED", ...times }).action).toBe("ignore");
    }
  });
});

describe("currentInterview", () => {
  const NOW = new Date("2026-12-09T12:00:00Z");
  const at = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000);
  const row = (status: "BOOKED" | "RESCHEDULED" | "CANCELLED", from: number, to = from + 0.5) => ({
    status,
    startsAt: at(from),
    endsAt: at(to),
  });

  it("shows nothing before any booking", () => {
    expect(currentInterview([], NOW)).toBeNull();
  });

  it("shows the next booked time, not an old one or a replaced one", () => {
    const result = currentInterview(
      [row("RESCHEDULED", 3), row("BOOKED", 48), row("BOOKED", -48)],
      NOW,
    );
    expect(result).toMatchObject({ state: "booked", startsAt: at(48) });
  });

  it("falls back to the latest booked time once all have passed", () => {
    const result = currentInterview([row("BOOKED", -72), row("BOOKED", -24)], NOW);
    expect(result).toMatchObject({ state: "booked", startsAt: at(-24) });
  });

  it("says so when the only booking was cancelled", () => {
    expect(currentInterview([row("CANCELLED", 5)], NOW)).toEqual({ state: "cancelled" });
  });
});
