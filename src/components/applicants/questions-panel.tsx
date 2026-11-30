"use client";

import { Sparkles } from "lucide-react";
import { generateQuestions } from "@/actions/review";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { Badge } from "@/components/ui/badge";
import type { InterviewQuestion } from "@/lib/ai/schemas";
import { formatDate } from "@/lib/format";

const CATEGORY_LABELS: Record<InterviewQuestion["category"], string> = {
  TECHNICAL: "Technical",
  BEHAVIORAL: "Behavioral",
  GAP_PROBE: "Gap probe",
  PROJECT_DEEP_DIVE: "Project deep dive",
};

export function QuestionsPanel({
  applicationId,
  questions,
  generatedAt,
  ready,
}: {
  applicationId: string;
  questions: InterviewQuestion[];
  generatedAt: string | null;
  ready: boolean;
}) {
  const { pending, run } = useServerAction();
  const hasQuestions = questions.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          type="button"
          size="sm"
          variant={hasQuestions ? "outline" : "default"}
          pending={pending}
          disabled={!ready}
          onClick={() => run(() => generateQuestions(applicationId))}
        >
          {!pending && <Sparkles />}
          {pending ? "Writing questions..." : hasQuestions ? "Regenerate" : "Generate questions"}
        </SubmitButton>
        {generatedAt && (
          <span className="text-muted-foreground text-xs">Generated {formatDate(generatedAt)}</span>
        )}
        {!ready && (
          <span className="text-muted-foreground text-xs">
            Available once the resume has been processed.
          </span>
        )}
      </div>

      <ol className="space-y-3">
        {questions.map((item, index) => (
          <li key={index} className="space-y-2 rounded-lg border p-3">
            <Badge variant="secondary">{CATEGORY_LABELS[item.category]}</Badge>
            <p className="font-medium">
              {index + 1}. {item.question}
            </p>
            <details className="text-sm">
              <summary className="text-primary cursor-pointer">What to listen for</summary>
              <p className="mt-2">{item.whatGoodLooksLike}</p>
              <p className="text-muted-foreground mt-2">
                <span className="font-medium">Follow-up:</span> {item.followUp}
              </p>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
