"use client";

import { useState } from "react";
import { setApplicationStatus } from "@/actions/review";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** Rejection always asks for confirmation: it emails the candidate. */
export function RejectButton({
  applicationId,
  candidateName,
  size,
  children,
}: {
  applicationId: string;
  candidateName: string;
  size?: "sm" | "default";
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useServerAction();

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size={size} aria-label={`Reject ${candidateName}`}>
          {children}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reject {candidateName}?</AlertDialogTitle>
          <AlertDialogDescription>
            The candidate will see the new status and get an email notification.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <SubmitButton
            type="button"
            variant="destructive"
            pending={pending}
            onClick={() =>
              run(
                () => setApplicationStatus(applicationId, "REJECTED"),
                () => setOpen(false),
              )
            }
          >
            Reject
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
