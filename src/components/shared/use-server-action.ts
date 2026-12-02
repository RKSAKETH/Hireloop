"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { notify } from "@/lib/notify";
import type { ActionResult, FieldErrors } from "@/lib/action-result";

/** Runs a server action with a pending flag, toasts and field errors. */
export function useServerAction() {
  const [pending, startTransition] = useTransition();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function run<T>(
    action: () => Promise<ActionResult<T>>,
    onSuccess?: (data: T) => void,
    // Runs inside the transition, so useOptimistic updates last as long as the action.
    optimistic?: () => void,
  ) {
    startTransition(async () => {
      optimistic?.();
      try {
        const result = await action();
        if (result.ok) {
          setFieldErrors({});
          if (result.message) notify.success(result.message);
          onSuccess?.(result.data);
        } else {
          setFieldErrors(result.fieldErrors ?? {});
          notify.error(result.error);
        }
      } catch (error) {
        unstable_rethrow(error);
        notify.error("We could not reach the server. Please try again.");
      }
    });
  }

  return { pending, fieldErrors, run };
}
