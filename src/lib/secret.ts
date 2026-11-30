import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

/** Constant-time comparison. Hashing first gives both buffers the same length. */
export function secretsMatch(provided: string, expected: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(provided), hash(expected));
}
