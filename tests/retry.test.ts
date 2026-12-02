import { describe, expect, it } from "vitest";
import { PROCESSING_MESSAGES, isPermanentFailure } from "@/lib/processing-messages";
import {
  AUTO_MAX_ATTEMPTS,
  RETRY_WINDOW_MS,
  backoffMs,
  isDueForRetry,
  pickNext,
  type RetryCandidate,
} from "@/lib/retry";
import { MAX_PROCESSING_ATTEMPTS } from "@/lib/limits";

const NOW = new Date("2026-12-02T12:00:00Z");
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

function candidate(patch: Partial<RetryCandidate> = {}): RetryCandidate {
  return {
    id: "a",
    processingStatus: "FAILED",
    processingAttempts: 1,
    processingError: PROCESSING_MESSAGES.rateLimited,
    createdAt: ago(60 * 5),
    updatedAt: ago(20),
    ...patch,
  };
}

describe("failure kinds", () => {
  it("treats problems with the file as permanent", () => {
    expect(isPermanentFailure(PROCESSING_MESSAGES.notAResume)).toBe(true);
    expect(isPermanentFailure(PROCESSING_MESSAGES.nothingFound)).toBe(true);
    expect(isPermanentFailure(PROCESSING_MESSAGES.unreadable)).toBe(true);
  });

  it("treats service trouble as worth retrying", () => {
    for (const message of [
      PROCESSING_MESSAGES.rateLimited,
      PROCESSING_MESSAGES.unavailable,
      PROCESSING_MESSAGES.tookTooLong,
      PROCESSING_MESSAGES.generic,
    ]) {
      expect(isPermanentFailure(message)).toBe(false);
    }
    expect(isPermanentFailure(null)).toBe(false);
  });
});

describe("backoff", () => {
  it("waits longer after each attempt and then stops growing", () => {
    const waits = [1, 2, 3, 4, 5, 9].map(backoffMs);
    expect(waits).toEqual([...waits].sort((a, b) => a - b));
    expect(waits[0]).toBe(5 * 60_000);
    expect(waits[4]).toBe(waits[3]);
  });
});

describe("isDueForRetry", () => {
  it("retries a failure once its wait is over", () => {
    expect(isDueForRetry(candidate({ updatedAt: ago(20) }), NOW)).toBe(true);
    expect(isDueForRetry(candidate({ updatedAt: ago(2) }), NOW)).toBe(false);
  });

  it("never retries a failure the file caused", () => {
    expect(isDueForRetry(candidate({ processingError: PROCESSING_MESSAGES.notAResume }), NOW)).toBe(
      false,
    );
  });

  it("retries a run that was cut off, but not one that is still working", () => {
    const base = { processingStatus: "PROCESSING" as const, processingError: null };
    expect(isDueForRetry(candidate({ ...base, updatedAt: ago(5) }), NOW)).toBe(true);
    expect(
      isDueForRetry(candidate({ ...base, updatedAt: new Date(NOW.getTime() - 30_000) }), NOW),
    ).toBe(false);
  });

  it("leaves finished and waiting applications alone", () => {
    expect(isDueForRetry(candidate({ processingStatus: "READY" }), NOW)).toBe(false);
    expect(isDueForRetry(candidate({ processingStatus: "PENDING" }), NOW)).toBe(false);
  });

  it("stops after the automatic attempts, leaving some for the manager", () => {
    expect(AUTO_MAX_ATTEMPTS).toBeLessThan(MAX_PROCESSING_ATTEMPTS);
    expect(isDueForRetry(candidate({ processingAttempts: AUTO_MAX_ATTEMPTS }), NOW)).toBe(false);
    expect(
      isDueForRetry(
        candidate({ processingAttempts: AUTO_MAX_ATTEMPTS - 1, updatedAt: ago(600) }),
        NOW,
      ),
    ).toBe(true);
  });

  it("ignores applications that are too old", () => {
    const old = new Date(NOW.getTime() - RETRY_WINDOW_MS - 60_000);
    expect(isDueForRetry(candidate({ createdAt: old }), NOW)).toBe(false);
  });
});

describe("pickNext", () => {
  it("takes the one that has waited longest", () => {
    const list = [
      candidate({ id: "recent", updatedAt: ago(30) }),
      candidate({ id: "oldest", updatedAt: ago(300) }),
      candidate({ id: "middle", updatedAt: ago(120) }),
    ];
    expect(pickNext(list, NOW)).toBe("oldest");
  });

  it("returns nothing when nothing is due", () => {
    expect(pickNext([], NOW)).toBeNull();
    expect(pickNext([candidate({ updatedAt: ago(1) })], NOW)).toBeNull();
  });
});
