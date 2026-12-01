import { z } from "zod";

export const COMPARE_MIN = 2;
export const COMPARE_MAX = 3;

/** Application ids from the address: valid, without repeats, and at most three. */
export function compareIds(value: string | string[] | undefined): string[] {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  const valid = list.filter((item) => z.uuid().safeParse(item).success);
  return [...new Set(valid)].slice(0, COMPARE_MAX);
}
