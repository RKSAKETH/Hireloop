"use client";

import { CalendarPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { sendInterviewInvite } from "@/actions/chat";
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
import { Textarea } from "@/components/ui/textarea";
import { INVITE_NOTE_MAX, type ChatMessage } from "@/lib/messages";

export function InviteDialog({
  conversationId,
  calLink,
  onSent,
}: {
  conversationId: string;
  calLink: string | null;
  onSent: (message: ChatMessage) => void;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const { pending, run } = useServerAction();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    run(
      () => sendInterviewInvite({ conversationId, note }),
      (message) => {
        onSent(message);
        setNote("");
        setOpen(false);
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <CalendarPlus /> Send interview invite
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send interview invite</DialogTitle>
          <DialogDescription>
            {calLink
              ? `The candidate will get a booking card for ${calLink}`
              : "You need a Cal.com booking link before you can send invites."}
          </DialogDescription>
        </DialogHeader>
        {calLink ? (
          <form onSubmit={submit} className="space-y-4">
            <Field id="inviteNote" label="Note" optional>
              <Textarea
                id="inviteNote"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={INVITE_NOTE_MAX}
                rows={4}
              />
            </Field>
            <SubmitButton pending={pending} className="w-full">
              Send invite
            </SubmitButton>
          </form>
        ) : (
          <Button asChild>
            <Link href="/manager/settings">Add your link in Settings</Link>
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
