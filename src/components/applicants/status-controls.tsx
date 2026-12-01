"use client";

import { useApplicationStatus } from "@/components/applicants/application-status-provider";
import { RejectButton } from "@/components/applicants/reject-button";
import { NativeSelect } from "@/components/shared/native-select";
import { APPLICATION_STATUS_LABELS } from "@/lib/format";
import { canChangeStatus, MANAGER_STATUSES } from "@/lib/status";

export function StatusControls({ candidateName }: { candidateName: string }) {
  const { status, pending, change } = useApplicationStatus();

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
          const next = MANAGER_STATUSES.find((option) => option === event.target.value);
          if (next) change(next);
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
        <RejectButton candidateName={candidateName}>Reject</RejectButton>
      )}
    </div>
  );
}
