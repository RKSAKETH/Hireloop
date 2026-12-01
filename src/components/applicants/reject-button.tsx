"use client";

import { useState } from "react";
import { useApplicationStatus } from "@/components/applicants/application-status-provider";
import { SubmitButton } from "@/components/shared/submit-button";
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
  candidateName,
  size,
  children,
}: {
  candidateName: string;
  size?: "sm" | "default";
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { pending, change } = useApplicationStatus();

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
            onClick={() => {
              setOpen(false);
              change("REJECTED");
            }}
          >
            Reject
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
