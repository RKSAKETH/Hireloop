import { toast, type ExternalToast } from "sonner";

// Good news goes quickly; a problem stays long enough to read and can be dismissed.
const DURATION = { success: 3500, info: 5000, error: 8000 } as const;

type Options = Omit<ExternalToast, "duration">;

/**
 * Pop-up notifications. The message is also the id, so the same message shown twice, for
 * example by a double click, appears once instead of stacking up.
 */
export const notify = {
  success: (message: string, options: Options = {}) =>
    toast.success(message, { id: message, duration: DURATION.success, ...options }),
  info: (message: string, options: Options = {}) =>
    toast.info(message, { id: message, duration: DURATION.info, ...options }),
  error: (message: string, options: Options = {}) =>
    toast.error(message, { id: message, duration: DURATION.error, closeButton: true, ...options }),
};
