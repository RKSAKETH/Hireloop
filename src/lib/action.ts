import "server-only";

import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ActionResult, FieldErrors } from "@/lib/action-result";
import { AppError } from "@/lib/errors";
import { logError } from "@/lib/log";

/**
 * Wraps every server action so the client always receives a readable result and
 * never a stack trace.
 */
export async function runAction<T>(
  scope: string,
  action: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await action();
  } catch (error) {
    unstable_rethrow(error); // let redirect() and notFound() through
    if (error instanceof z.ZodError) {
      const fieldErrors = z.flattenError(error).fieldErrors as FieldErrors;
      const first = error.issues[0]?.message ?? "Please check your input.";
      return { ok: false, error: first, fieldErrors };
    }
    if (error instanceof AppError) return { ok: false, error: error.message };
    logError(scope, error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
