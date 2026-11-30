"use client";

import { useState } from "react";
import { saveManagerNotes } from "@/actions/review";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { Textarea } from "@/components/ui/textarea";
import { MANAGER_NOTES_MAX } from "@/lib/validation/application";

export function NotesForm({
  applicationId,
  initialNotes,
}: {
  applicationId: string;
  initialNotes: string;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const { pending, run } = useServerAction();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveManagerNotes(applicationId, notes));
      }}
      className="space-y-2"
    >
      <Textarea
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        maxLength={MANAGER_NOTES_MAX}
        rows={5}
        aria-label="Private notes"
        placeholder="Only you can see these notes."
      />
      <SubmitButton pending={pending} size="sm">
        Save notes
      </SubmitButton>
    </form>
  );
}
