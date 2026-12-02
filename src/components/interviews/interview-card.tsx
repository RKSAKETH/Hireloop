import { CalendarCheck, CalendarX } from "lucide-react";
import { LocalTime } from "@/components/shared/local-time";
import type { CurrentInterview } from "@/lib/interview";

/** The interview time reported by Cal.com, or that it was cancelled. Nothing when unbooked. */
export function InterviewCard({
  interview,
  children,
}: {
  interview: CurrentInterview;
  children?: React.ReactNode;
}) {
  if (!interview) return null;

  return (
    <section aria-label="Interview" className="border-foreground bg-card space-y-3 border p-4">
      {interview.state === "booked" ? (
        <>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <CalendarCheck className="text-primary size-4" aria-hidden /> Interview booked
          </p>
          <p className="font-serif text-xl leading-snug">
            <LocalTime
              iso={interview.startsAt.toISOString()}
              end={interview.endsAt.toISOString()}
            />
          </p>
          <p className="text-muted-foreground text-xs">Shown in your time zone.</p>
        </>
      ) : (
        <p className="text-destructive flex items-center gap-2 text-sm font-semibold">
          <CalendarX className="size-4" aria-hidden /> The interview was cancelled
        </p>
      )}
      {children}
    </section>
  );
}
