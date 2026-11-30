/**
 * True if a browser request came from this site. Browsers always send `Origin` on
 * cross-origin POSTs, so a missing or different origin is refused.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  // Behind a proxy such as Vercel the public host is in x-forwarded-host.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
