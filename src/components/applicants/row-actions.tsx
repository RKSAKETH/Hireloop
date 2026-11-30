"use client";

import { Star, X } from "lucide-react";
import Link from "next/link";
import { setApplicationStatus } from "@/actions/review";
import { RejectButton } from "@/components/applicants/reject-button";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { Button } from "@/components/ui/button";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { canChangeStatus } from "@/lib/status";

export function RowActions({
  applicationId,
  candidateName,
  status,
}: {
  applicationId: string;
  candidateName: string;
  status: ApplicationStatus;
}) {
  const { pending, run } = useServerAction();

  return (
    <div className="flex justify-end gap-1">
      {canChangeStatus("MANAGER", status, "SHORTLISTED") && (
        <SubmitButton
          type="button"
          size="sm"
          variant="outline"
          pending={pending}
          onClick={() => run(() => setApplicationStatus(applicationId, "SHORTLISTED"))}
          aria-label={`Shortlist ${candidateName}`}
        >
          {!pending && <Star />} Shortlist
        </SubmitButton>
      )}
      {canChangeStatus("MANAGER", status, "REJECTED") && (
        <RejectButton applicationId={applicationId} candidateName={candidateName} size="sm">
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
