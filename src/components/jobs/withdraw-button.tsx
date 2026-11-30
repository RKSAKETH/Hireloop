"use client";

import { useState } from "react";
import { withdrawApplication } from "@/actions/candidate";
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

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useServerAction();

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Withdraw application</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Withdraw this application?</AlertDialogTitle>
          <AlertDialogDescription>
            This cannot be undone, and you will not be able to apply to this job again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <SubmitButton
            type="button"
            variant="destructive"
            pending={pending}
            onClick={() =>
              run(
                () => withdrawApplication(applicationId),
                () => setOpen(false),
              )
            }
          >
            Withdraw
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
