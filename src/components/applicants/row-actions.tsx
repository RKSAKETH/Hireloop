"use client";

import { Star, X } from "lucide-react";
import Link from "next/link";
import { useApplicationStatus } from "@/components/applicants/application-status-provider";
import { RejectButton } from "@/components/applicants/reject-button";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { canChangeStatus } from "@/lib/status";

export function RowActions({
  applicationId,
  candidateName,
}: {
  applicationId: string;
  candidateName: string;
}) {
  const { status, pending, change } = useApplicationStatus();

  return (
    <div className="flex justify-end gap-1 max-md:flex-wrap max-md:justify-start">
      {canChangeStatus("MANAGER", status, "SHORTLISTED") && (
        <SubmitButton
          type="button"
          size="sm"
          variant="outline"
          pending={pending}
          onClick={() => change("SHORTLISTED")}
          aria-label={`Shortlist ${candidateName}`}
        >
          {!pending && <Star />} Shortlist
        </SubmitButton>
      )}
      {canChangeStatus("MANAGER", status, "REJECTED") && (
        <RejectButton candidateName={candidateName} size="sm">
          <X /> Reject
        </RejectButton>
      )}
      <Button asChild size="sm">
        <Link href={`/manager/applications/${applicationId}`}>
          Open<span className="sr-only"> {candidateName}</span>
        </Link>
      </Button>
    </div>
  );
}
