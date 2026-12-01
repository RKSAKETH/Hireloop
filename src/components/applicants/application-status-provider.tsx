"use client";

import { createContext, useContext, useOptimistic } from "react";
import { setApplicationStatus } from "@/actions/review";
import { ApplicationStatusBadge } from "@/components/shared/status-badges";
import { useServerAction } from "@/components/shared/use-server-action";
import type { ApplicationStatus } from "@/generated/prisma/enums";

type StatusContextValue = {
  applicationId: string;
  status: ApplicationStatus;
  pending: boolean;
  change: (to: ApplicationStatus, onSuccess?: () => void) => void;
};

const StatusContext = createContext<StatusContextValue | null>(null);

/**
 * Shows a status change the moment the manager makes it, while it is saved. If saving
 * fails, React drops the optimistic value and an error message explains why.
 */
export function ApplicationStatusProvider({
  applicationId,
  status,
  children,
}: {
  applicationId: string;
  status: ApplicationStatus;
  children: React.ReactNode;
}) {
  const [shown, setShown] = useOptimistic(status);
  const { pending, run } = useServerAction();

  function change(to: ApplicationStatus, onSuccess?: () => void) {
    run(
      () => setApplicationStatus(applicationId, to),
      onSuccess,
      () => setShown(to),
    );
  }

  return (
    <StatusContext value={{ applicationId, status: shown, pending, change }}>
      {children}
    </StatusContext>
  );
}

export function useApplicationStatus(): StatusContextValue {
  const value = useContext(StatusContext);
  if (!value) throw new Error("ApplicationStatusProvider is missing");
  return value;
}

export function ManagedStatusBadge() {
  return <ApplicationStatusBadge status={useApplicationStatus().status} />;
}
