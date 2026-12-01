"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { WithdrawButton } from "@/components/jobs/withdraw-button";
import { Journey } from "@/components/shared/journey";
import { ApplicationStatusBadge } from "@/components/shared/status-badges";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { formatDate } from "@/lib/format";
import { liveStatus, mergeMessages, type ChatMessage } from "@/lib/messages";
import { canChangeStatus } from "@/lib/status";

type LiveValue = {
  status: ApplicationStatus;
  systemMessages: ChatMessage[];
  publish: (messages: ChatMessage[]) => void;
};

const LiveContext = createContext<LiveValue | null>(null);

/**
 * The candidate's view of one application. The chat already receives live messages and
 * shares them here, so the status and timeline change without reloading the page.
 */
export function LiveApplication({
  status,
  statusChangedAt,
  initialMessages,
  children,
}: {
  status: ApplicationStatus;
  statusChangedAt: string | null;
  initialMessages: ChatMessage[];
  children: React.ReactNode;
}) {
  const [received, setReceived] = useState<ChatMessage[]>([]);
  const publish = useCallback((messages: ChatMessage[]) => {
    const system = messages.filter((message) => message.type === "SYSTEM");
    if (system.length) setReceived((current) => mergeMessages(current, system));
  }, []);

  const systemMessages = mergeMessages(
    initialMessages.filter((message) => message.type === "SYSTEM"),
    received,
  );
  const current = liveStatus({ status, changedAt: statusChangedAt }, systemMessages);

  return <LiveContext value={{ status: current, systemMessages, publish }}>{children}</LiveContext>;
}

/** Null outside a LiveApplication, for example in the manager's chat. */
export const useLiveApplication = () => useContext(LiveContext);

function useRequiredLiveApplication(): LiveValue {
  const value = useLiveApplication();
  if (!value) throw new Error("LiveApplication is missing");
  return value;
}

export function LiveStatusBadge() {
  return <ApplicationStatusBadge status={useRequiredLiveApplication().status} />;
}

export function LiveJourney({ className }: { className?: string }) {
  return <Journey status={useRequiredLiveApplication().status} className={className} />;
}

export function LiveWithdrawButton({ applicationId }: { applicationId: string }) {
  const { status } = useRequiredLiveApplication();
  if (!canChangeStatus("CANDIDATE", status, "WITHDRAWN")) return null;
  return <WithdrawButton applicationId={applicationId} />;
}

export function LiveTimeline({ appliedAt }: { appliedAt: string }) {
  const { systemMessages } = useRequiredLiveApplication();
  const entries = [
    { key: "applied", label: "Application submitted", at: appliedAt },
    ...systemMessages.map((message) => ({
      key: message.id,
      label: message.body,
      at: message.createdAt,
    })),
  ];

  return (
    <ol aria-live="polite" className="border-primary/40 ml-1 space-y-4 border-l-2 pl-4">
      {entries.map((entry) => (
        <li key={entry.key} className="relative">
          <span
            className="bg-primary absolute top-1.5 -left-[1.3rem] size-2.5 rounded-full"
            aria-hidden
          />
          <p className="text-sm font-medium">{entry.label}</p>
          <p className="text-muted-foreground text-xs">{formatDate(entry.at)}</p>
        </li>
      ))}
    </ol>
  );
}
