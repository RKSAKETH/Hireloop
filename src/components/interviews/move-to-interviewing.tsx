"use client";

import { MessagesSquare } from "lucide-react";
import { useApplicationStatus } from "@/components/applicants/application-status-provider";
import { SubmitButton } from "@/components/shared/submit-button";

/**
 * Offered once an interview is booked. Booking never changes the status by itself: the
 * manager decides, and the candidate is emailed when they do.
 */
export function MoveToInterviewing() {
  const { status, pending, change } = useApplicationStatus();
  if (status !== "SUBMITTED" && status !== "SHORTLISTED") return null;

  return (
    <div className="space-y-1.5">
      <SubmitButton
        type="button"
        size="sm"
        variant="outline"
        pending={pending}
        onClick={() => change("INTERVIEWING")}
      >
        {!pending && <MessagesSquare />} Move to Interviewing
      </SubmitButton>
      <p className="text-muted-foreground text-xs">The candidate gets an email when you do.</p>
    </div>
  );
}
