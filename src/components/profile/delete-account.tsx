"use client";

import { useState } from "react";
import { deleteCandidateAccount } from "@/actions/account";
import { Field } from "@/components/shared/field";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function DeleteAccount() {
  const [confirmation, setConfirmation] = useState("");
  const { pending, run } = useServerAction();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    run(
      () => deleteCandidateAccount(confirmation),
      // A full page load on purpose: it discards every cached signed-in page.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      () => window.location.assign("/"),
    );
  }

  return (
    <Dialog onOpenChange={() => setConfirmation("")}>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete my account</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>
            This permanently removes your profile, applications, resume files and conversations. It
            cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field id="confirmation" label="Type DELETE to confirm">
            <Input
              id="confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
            />
          </Field>
          <SubmitButton
            pending={pending}
            disabled={confirmation !== "DELETE"}
            variant="destructive"
            className="w-full"
          >
            Permanently delete
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
