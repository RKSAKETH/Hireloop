"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState } from "react";
import { setApplicationStatus } from "@/actions/review";
import { NativeSelect } from "@/components/shared/native-select";
import { ScoreReceipt } from "@/components/shared/score-receipt";
import { useServerAction } from "@/components/shared/use-server-action";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { APPLICATION_STATUS_LABELS } from "@/lib/format";
import { canChangeStatus, MANAGER_STATUSES } from "@/lib/status";
import { cn } from "@/lib/utils";

export type BoardCard = {
  id: string;
  name: string;
  status: ApplicationStatus;
  overallScore: number | null;
  similarityScore: number | null;
  skillScore: number | null;
  experienceScore: number | null;
  suspicious: boolean;
};

type Move = { card: BoardCard; to: (typeof MANAGER_STATUSES)[number] };

/**
 * One column per stage. Cards can be dragged, or moved with the menu on each card for
 * keyboard and touch. Every move is confirmed, because it emails the candidate.
 */
export function PipelineBoard({ cards }: { cards: BoardCard[] }) {
  const [shown, applyMove] = useOptimistic(cards, (current, move: Move) =>
    current.map((card) => (card.id === move.card.id ? { ...card, status: move.to } : card)),
  );
  const [proposed, setProposed] = useState<Move | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<ApplicationStatus | null>(null);
  const { pending, run } = useServerAction();

  function propose(cardId: string, to: ApplicationStatus) {
    const card = shown.find((item) => item.id === cardId);
    const target = MANAGER_STATUSES.find((status) => status === to);
    if (!card || !target || pending || !canChangeStatus("MANAGER", card.status, target)) return;
    setProposed({ card, to: target });
  }

  function confirm() {
    if (!proposed) return;
    const move = proposed;
    setProposed(null);
    run(
      () => setApplicationStatus(move.card.id, move.to),
      undefined,
      () => applyMove(move),
    );
  }

  return (
    <>
      <div className="grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-3">
        {MANAGER_STATUSES.map((status) => {
          const column = shown.filter((card) => card.status === status);
          return (
            <section
              key={status}
              aria-label={APPLICATION_STATUS_LABELS[status]}
              onDragOver={(event) => {
                if (!dragged) return;
                event.preventDefault();
                setOver(status);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(event) => {
                event.preventDefault();
                if (dragged) propose(dragged, status);
                setDragged(null);
                setOver(null);
              }}
              className={cn(
                "border-foreground bg-muted/50 min-h-96 space-y-3 border-t-4 p-3",
                over === status && "bg-accent",
              )}
            >
              <h2 className="flex items-baseline justify-between text-xl">
                {APPLICATION_STATUS_LABELS[status]}
                <span className="font-mono text-sm tabular-nums">{column.length}</span>
              </h2>
              {column.length === 0 && (
                <p className="text-muted-foreground border border-dashed p-4 text-center text-sm">
                  Nobody here
                </p>
              )}
              <ul className="space-y-3">
                {column.map((card) => (
                  <li
                    key={card.id}
                    draggable={!pending}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", card.id);
                      setDragged(card.id);
                    }}
                    onDragEnd={() => {
                      setDragged(null);
                      setOver(null);
                    }}
                    className="bg-card space-y-2.5 border p-3 md:cursor-grab"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/manager/applications/${card.id}`}
                        draggable={false}
                        className="min-w-0 font-medium break-words hover:underline"
                      >
                        {card.name}
                      </Link>
                      <span className="font-serif text-3xl leading-none tabular-nums">
                        {card.overallScore === null ? "-" : Math.round(card.overallScore)}
                      </span>
                    </div>
                    {card.overallScore !== null && (
                      <ScoreReceipt
                        className="h-2"
                        similarity={card.similarityScore ?? 0}
                        skills={card.skillScore ?? 0}
                        experience={card.experienceScore ?? 0}
                      />
                    )}
                    {card.suspicious && (
                      <p className="text-destructive flex items-center gap-1 text-xs font-medium">
                        <ShieldAlert className="size-3.5" aria-hidden /> Check resume
                      </p>
                    )}
                    <NativeSelect
                      aria-label={`Move ${card.name}`}
                      value={card.status}
                      disabled={pending}
                      onChange={(event) =>
                        propose(card.id, event.target.value as ApplicationStatus)
                      }
                    >
                      {MANAGER_STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {APPLICATION_STATUS_LABELS[option]}
                        </option>
                      ))}
                    </NativeSelect>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <AlertDialog open={proposed !== null} onOpenChange={(open) => !open && setProposed(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Move {proposed?.card.name} to {proposed && APPLICATION_STATUS_LABELS[proposed.to]}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The candidate will see the new status and get an email notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant={proposed?.to === "REJECTED" ? "destructive" : "default"}
              onClick={confirm}
            >
              Move
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
