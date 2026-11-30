export type CalLink = {
  /** Canonical https URL. */
  url: string;
  /** Path used by the Cal.com embed, for example "ada/30min". */
  path: string;
};

// Deliberately a whole-string allow-list rather than URL parsing: no userinfo, port,
// query, fragment, percent-encoding, backslash or lookalike host can match.
const CAL_URL = /^https:\/\/(www\.)?cal\.com\/([A-Za-z0-9._\-/]+)$/;
const MAX_LENGTH = 200;

/**
 * Validates a Cal.com booking link. Links are shown to candidates in chat, so
 * anything that could lead elsewhere (phishing) is rejected.
 */
export function parseCalLink(input: unknown): CalLink | null {
  if (typeof input !== "string") return null;
  const value = input.trim();
  if (value.length > MAX_LENGTH) return null;

  const match = CAL_URL.exec(value);
  if (!match) return null;

  const path = (match[2] ?? "").replace(/\/$/, "");
  const segments = path.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
    return null;
  }

  return { url: `https://${match[1] ?? ""}cal.com/${path}`, path };
}

/** Booking URL with the attendee prefilled, for the "open in new tab" fallback. */
export function prefilledCalUrl(link: CalLink, attendee: { name: string; email: string }): string {
  const url = new URL(link.url);
  url.searchParams.set("name", attendee.name);
  url.searchParams.set("email", attendee.email);
  return url.toString();
}
