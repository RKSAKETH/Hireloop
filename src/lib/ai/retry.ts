export const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 1_000;
const MIN_ATTEMPT_MS = 4_000;

/** HTTP status of a Gemini SDK error, if it has one. */
export function errorStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("status" in error)) return undefined;
  return typeof error.status === "number" ? error.status : undefined;
}

export function isRetryable(error: unknown): boolean {
  const status = errorStatus(error);
  return status !== undefined && (status === 429 || (status >= 500 && status < 600));
}

/**
 * Retries rate limits and server errors with exponential backoff (1s, 2s, ...).
 * `deadline` is a timestamp: no retry starts unless there is still time to finish it,
 * so a serverless function records a failure instead of being killed mid-way.
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  options: {
    deadline?: number;
    sleep?: (ms: number) => Promise<void>;
    random?: () => number;
  } = {},
): Promise<T> {
  const sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const random = options.random ?? Math.random;

  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= MAX_ATTEMPTS || !isRetryable(error)) throw error;
      // Jitter spreads out retries from concurrent requests.
      const delay = BASE_DELAY_MS * 2 ** (attempt - 1) + Math.floor(random() * 250);
      if (options.deadline && Date.now() + delay + MIN_ATTEMPT_MS > options.deadline) throw error;
      await sleep(delay);
    }
  }
}
