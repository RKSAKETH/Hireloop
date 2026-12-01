/** The model answered, but not with usable output. */
export class AiResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiResponseError";
  }
}

/** The time budget ran out before a call could start, or a call took too long. */
export class AiTimeoutError extends Error {
  constructor() {
    super("No time left for the AI request");
    this.name = "AiTimeoutError";
  }
}

/** Time allowed for one call: its own limit, cut short by the overall deadline. */
export function callTimeout(timeoutMs: number, deadline?: number): number {
  const remaining = deadline ? deadline - Date.now() : timeoutMs;
  if (remaining < 1_000) throw new AiTimeoutError();
  return Math.min(timeoutMs, remaining);
}
