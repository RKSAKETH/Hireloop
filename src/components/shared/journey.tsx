import type { ApplicationStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

const STEPS = ["Sent", "Shortlisted", "Interview", "Decision"] as const;

const REACHED: Record<ApplicationStatus, number> = {
  SUBMITTED: 0,
  SHORTLISTED: 1,
  INTERVIEWING: 2,
  OFFERED: 3,
  // A closed application keeps no record here of the stages it passed.
  REJECTED: 0,
  WITHDRAWN: 0,
};

const OUTCOME: Partial<Record<ApplicationStatus, string>> = {
  OFFERED: "Offer",
  REJECTED: "Not selected",
  WITHDRAWN: "Withdrawn",
};

/** Where one application stands, as a line a candidate can read at a glance. */
export function Journey({ status, className }: { status: ApplicationStatus; className?: string }) {
  const reached = REACHED[status];
  const closed = status === "REJECTED" || status === "WITHDRAWN";

  return (
    <ol aria-label="Application progress" className={cn("grid grid-cols-4 gap-1.5", className)}>
      {STEPS.map((step, index) => {
        const last = index === STEPS.length - 1;
        const done = index <= reached;
        const ended = closed && last;
        const label = last ? (OUTCOME[status] ?? step) : step;
        return (
          <li
            key={step}
            aria-current={ended || (!closed && index === reached) ? "step" : undefined}
            className={cn(
              "border-t-4 pt-1.5 text-xs",
              ended
                ? "border-destructive text-destructive font-semibold"
                : done
                  ? "border-foreground font-semibold"
                  : "border-border text-muted-foreground border-dashed",
            )}
          >
            {label}
            <span className="sr-only">{ended || done ? " (reached)" : " (not reached)"}</span>
          </li>
        );
      })}
    </ol>
  );
}
