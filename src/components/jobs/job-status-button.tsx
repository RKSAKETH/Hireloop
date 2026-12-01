"use client";

import { useRouter } from "next/navigation";
import { setJobStatus } from "@/actions/jobs";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import type { JobStatus } from "@/generated/prisma/enums";

const ACTIONS: Record<JobStatus, { next: JobStatus; label: string }> = {
  DRAFT: { next: "OPEN", label: "Publish" },
  OPEN: { next: "CLOSED", label: "Close job" },
  CLOSED: { next: "OPEN", label: "Reopen" },
};

export function JobStatusButton({ jobId, status }: { jobId: string; status: JobStatus }) {
  const router = useRouter();
  const { pending, run } = useServerAction();
  const { next, label } = ACTIONS[status];

  return (
    <SubmitButton
      type="button"
      pending={pending}
      variant={status === "OPEN" ? "outline" : "default"}
      onClick={() =>
        run(
          () => setJobStatus(jobId, next),
          () => {
            if (next === "OPEN") router.push("/manager/jobs");
          },
        )
      }
    >
      {label}
    </SubmitButton>
  );
}
