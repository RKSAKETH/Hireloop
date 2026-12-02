"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { generateQuestions, type GeneratedQuestions } from "@/actions/review";
import { setQuestionScore } from "@/actions/scores";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import type { InterviewQuestion } from "@/lib/ai/schemas";
import { formatDate } from "@/lib/format";
import { RATINGS, SCORE_NOTE_MAX, summarize, type QuestionScore } from "@/lib/scorecard";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<InterviewQuestion["category"], string> = {
  TECHNICAL: "Technical",
  BEHAVIORAL: "Behavioral",
  GAP_PROBE: "Gap probe",
  PROJECT_DEEP_DIVE: "Project deep dive",
};

type Scores = Record<number, QuestionScore>;

export function QuestionsPanel({
  applicationId,
  questionSetId: savedSetId,
  questions: savedQuestions,
  scores: savedScores,
  generatedAt: savedAt,
  ready,
}: {
  applicationId: string;
  questionSetId: string | null;
  questions: InterviewQuestion[];
  scores: Scores;
  generatedAt: string | null;
  ready: boolean;
}) {
  const { pending, run } = useServerAction();
  // The action's answer arrives before the re-rendered page, so it is shown directly.
  const [received, setReceived] = useState<GeneratedQuestions | null>(null);
  const [answered, setAnswered] = useState(false);
  const newer = received && (!savedAt || received.generatedAt > savedAt) ? received : null;
  const questions = newer?.questions ?? savedQuestions;
  const generatedAt = newer?.generatedAt ?? savedAt;
  const questionSetId = newer?.questionSetId ?? savedSetId;
  const writing = pending && !answered;
  const hasQuestions = questions.length > 0;

  // Ratings are kept per question set, so a new set starts with none.
  const [edits, setEdits] = useState<{ setId: string | null; scores: Scores }>({
    setId: savedSetId,
    scores: savedScores,
  });
  const scores = edits.setId === questionSetId ? edits.scores : newer ? {} : savedScores;
  const { rated, total, average } = summarize(
    Object.values(scores).map((score) => score.rating),
    questions.length,
  );
  const { run: save } = useServerAction();

  function generate() {
    setAnswered(false);
    run(
      () => generateQuestions(applicationId),
      (result) => {
        setReceived(result);
        setAnswered(true);
      },
    );
  }

  function record(index: number, rating: number | null, note: string) {
    if (!questionSetId) return;
    const next = { ...scores };
    if (rating === null) delete next[index];
    else next[index] = { rating, note };
    setEdits({ setId: questionSetId, scores: next });
    save(() =>
      setQuestionScore(applicationId, {
        questionSetId,
        questionIndex: index,
        rating,
        note: note.trim() || null,
      }),
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          type="button"
          size="sm"
          variant={hasQuestions ? "outline" : "default"}
          pending={writing}
          disabled={!ready || pending}
          onClick={generate}
        >
          {!writing && <Sparkles />}
          {writing ? "Writing questions..." : hasQuestions ? "Regenerate" : "Generate questions"}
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

      {hasQuestions && (
        <p
          aria-live="polite"
          className="border-foreground flex flex-wrap items-baseline gap-x-4 gap-y-1 border-y py-2 text-sm"
        >
          <span className="font-semibold">Your scorecard</span>
          <span className="font-serif text-2xl leading-none tabular-nums">
            {average === null ? "-" : average.toFixed(1)}
            <span className="text-muted-foreground font-sans text-xs"> of 4</span>
          </span>
          <span className="text-muted-foreground">
            {rated} of {total} answers rated. Only you can see this, and it does not change the
            ranking.
          </span>
        </p>
      )}

      <ol className="space-y-3">
        {questions.map((item, index) => {
          const score = scores[index];
          return (
            <li key={`${questionSetId}-${index}`} className="space-y-2 border p-3">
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

              <div className="space-y-2 border-t border-dashed pt-2">
                <div
                  role="radiogroup"
                  aria-label={`How did the answer to question ${index + 1} go`}
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="text-muted-foreground mr-1 text-xs">Their answer:</span>
                  {RATINGS.map((rating) => {
                    const on = score?.rating === rating.value;
                    return (
                      <button
                        key={rating.value}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => record(index, on ? null : rating.value, score?.note ?? "")}
                        className={cn(
                          "focus-visible:ring-ring/50 min-h-8 border px-3 text-xs font-medium outline-none focus-visible:ring-2",
                          on ? "bg-foreground text-background" : "hover:bg-muted",
                        )}
                      >
                        {rating.value} · {rating.label}
                      </button>
                    );
                  })}
                </div>
                {score && (
                  <Textarea
                    key={`${questionSetId}-${index}-note`}
                    defaultValue={score.note}
                    rows={2}
                    maxLength={SCORE_NOTE_MAX}
                    aria-label={`Note on question ${index + 1}`}
                    placeholder="A note for yourself, saved when you click away."
                    onBlur={(event) => {
                      const note = event.target.value;
                      if (note.trim() !== score.note.trim()) record(index, score.rating, note);
                    }}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
