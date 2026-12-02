/**
 * A small cookie that says who is signed in (role and display details), so pages that are
 * built once and cached, such as the job board, can still show the right navigation.
 * It only chooses what to display; it grants nothing, and every protected page and action
 * still verifies the session on the server.
 */
export const WHO_COOKIE = "hl_who";

export type WhoRole = "CANDIDATE" | "MANAGER";

export type Who = {
  role: WhoRole;
  name: string;
  avatarUrl: string | null;
  company: string | null;
};

export const ROLE_LABELS: Record<WhoRole, string> = {
  CANDIDATE: "Candidate",
  MANAGER: "Recruiter",
};

const MAX_TEXT = 60;
const MAX_URL = 300;

export function encodeWho(who: Who): string {
  const avatarUrl =
    who.avatarUrl && who.avatarUrl.startsWith("https://") && who.avatarUrl.length <= MAX_URL
      ? who.avatarUrl
      : null;
  return encodeURIComponent(
    JSON.stringify({
      r: who.role === "MANAGER" ? "M" : "C",
      n: who.name.slice(0, MAX_TEXT),
      a: avatarUrl,
      c: who.company ? who.company.slice(0, MAX_TEXT) : null,
    }),
  );
}

/** Reads a cookie value written by `encodeWho`. Anything else gives `null`. */
export function parseWho(raw: string | null | undefined): Who | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(decodeURIComponent(raw));
    if (typeof value !== "object" || value === null) return null;
    const { r, n, a, c } = value as Record<string, unknown>;
    if ((r !== "M" && r !== "C") || typeof n !== "string") return null;
    return {
      role: r === "M" ? "MANAGER" : "CANDIDATE",
      name: n.slice(0, MAX_TEXT),
      avatarUrl: typeof a === "string" && a.startsWith("https://") ? a : null,
      company: typeof c === "string" && c ? c : null,
    };
  } catch {
    return null;
  }
}

/** The value of one cookie from a `document.cookie` style string. */
export function cookieValue(cookies: string, name: string): string | null {
  for (const part of cookies.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}
