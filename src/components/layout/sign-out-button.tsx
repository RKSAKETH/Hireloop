"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { signOut } from "@/actions/auth";
import { SubmitButton } from "@/components/shared/submit-button";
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

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <SubmitButton pending={pending} className="w-full">
      Sign out
    </SubmitButton>
  );
}

/** A stand-alone sign-out button, for pages without the account menu. */
export function SignOutButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" aria-label="Sign out" onClick={() => setOpen(true)}>
        <LogOut />
        <span className="hidden sm:inline">Sign out</span>
      </Button>
      <SignOutDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Asks before signing out. Opened from the account menu. */
export function SignOutDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out?</AlertDialogTitle>
          <AlertDialogDescription>
            You will need to sign in again to use your account.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={signOut}>
            <ConfirmButton />
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
