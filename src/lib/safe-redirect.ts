const BACKSLASH = 92;
const DELETE = 127;
const FIRST_PRINTABLE = 32;

/**
 * Returns `next` only if it is a path inside this app. Anything that a browser could
 * treat as another origin (a double slash, a backslash, a scheme) is rejected, which
 * prevents open redirects after login.
 */
export function safeNextPath(next: unknown): string | null {
  if (typeof next !== "string" || next.length > 512) return null;
  if (!next.startsWith("/") || next.startsWith("//")) return null;

  // Browsers treat backslashes as slashes and strip tabs and newlines from URLs.
  for (let index = 0; index < next.length; index++) {
    const code = next.charCodeAt(index);
    if (code < FIRST_PRINTABLE || code === DELETE || code === BACKSLASH) return null;
  }
  return next;
}
