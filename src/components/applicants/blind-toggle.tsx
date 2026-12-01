"use client";

import { Eye, EyeOff } from "lucide-react";
import { setBlindReview } from "@/actions/blind";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";

export function BlindToggle({ on }: { on: boolean }) {
  const { pending, run } = useServerAction();

  return (
    <SubmitButton
      type="button"
      size="sm"
      variant={on ? "default" : "outline"}
      pending={pending}
      aria-pressed={on}
      title="Hides names, contact details and resumes until you shortlist someone"
      onClick={() => run(() => setBlindReview(!on))}
    >
      {!pending && (on ? <EyeOff /> : <Eye />)} Blind review {on ? "on" : "off"}
    </SubmitButton>
  );
}
