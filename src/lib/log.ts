/**
 * Error logging that cannot leak PII or secrets. Error messages from the database,
 * mail server or AI provider can echo user input, so production logs keep only the
 * error's type and status code. Pass identifiers (uuids) as context, never names,
 * emails or file contents.
 */
export function logError(
  scope: string,
  error: unknown,
  context: Record<string, string | number> = {},
): void {
  const details: Record<string, string | number> = { ...context };
  if (error instanceof Error) {
    details.name = error.name;
    const { code, status, responseCode } = error as Error & {
      code?: unknown;
      status?: unknown;
      responseCode?: unknown;
    };
    if (typeof code === "string" || typeof code === "number") details.code = code;
    if (typeof status === "number") details.status = status;
    if (typeof responseCode === "number") details.responseCode = responseCode;
    if (process.env.NODE_ENV === "development") details.message = error.message;
  }
  console.error(`[${scope}]`, details);
}
