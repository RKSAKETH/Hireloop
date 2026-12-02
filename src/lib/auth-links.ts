/** Where the sign-in service sends people back to after Google or an emailed link. */
export function callbackPath(next: string | null): string {
  return next ? `/auth/callback?next=${encodeURIComponent(next)}` : "/auth/callback";
}

/** A path with the page to return to after signing in, when there is one. */
export function withNext(path: string, next: string | null): string {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}
