import { z } from "zod";

export const uuidSchema = z.uuid("Invalid id");

/** Route params are user input; checking the shape first avoids database cast errors. */
export function isUuid(value: unknown): value is string {
  return uuidSchema.safeParse(value).success;
}
