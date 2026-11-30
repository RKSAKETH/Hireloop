"use client";

import { setApplicationStatus } from "@/actions/review";
import { RejectButton } from "@/components/applicants/reject-button";
import { NativeSelect } from "@/components/shared/native-select";
import { useServerAction } from "@/components/shared/use-server-action";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { APPLICATION_STATUS_LABELS } from "@/lib/format";
import { canChangeStatus, MANAGER_STATUSES } from "@/lib/status";

export function StatusControls({
  applicationId,
  candidateName,
  status,
}: {
  applicationId: string;
  candidateName: string;
  status: ApplicationStatus;
}) {
  const { pending, run } = useServerAction();

  if (status === "WITHDRAWN") {
    return (
      <p className="text-muted-foreground text-sm">The candidate withdrew this application.</p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <NativeSelect
        aria-label="Application status"
        className="w-44"
        value={status}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value;
          run(() => setApplicationStatus(applicationId, next));
        }}
      >
        {MANAGER_STATUSES.filter((option) => option !== "REJECTED" || status === "REJECTED").map(
          (option) => (
            <option key={option} value={option}>
              {APPLICATION_STATUS_LABELS[option]}
            </option>
          ),
        )}
      </NativeSelect>
      {canChangeStatus("MANAGER", status, "REJECTED") && (
        <RejectButton applicationId={applicationId} candidateName={candidateName}>
          Reject
        </RejectButton>
      )}
    </div>
  );
}
