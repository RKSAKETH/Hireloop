"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { JobReview } from "@/lib/job-assistant";

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2 text-sm font-semibold">{children}</h3>;
}

/**
 * Suggestions while the job is written. They never block saving or publishing, and the
 * manager decides what to do with each one.
 */
export function JobAssistant({
  review,
  onAddRequired,
  onAddNice,
  onSetYears,
}: {
  review: JobReview;
  onAddRequired: (skill: string) => void;
  onAddNice: (skill: string) => void;
  onSetYears: (years: number) => void;
}) {
  const { suggestions, wording, notes, yearsInText } = review;
  const count = suggestions.length + wording.length + notes.length + (yearsInText === null ? 0 : 1);

  return (
    <section
      aria-labelledby="assistant"
      className="border-foreground bg-card space-y-5 border p-4 sm:col-span-2"
    >
      <div>
        <h2 id="assistant" className="text-2xl">
          Before you publish
        </h2>
        <p className="text-muted-foreground text-sm">
          {count === 0
            ? "Nothing to suggest right now. These checks update as you write."
            : `${count} ${count === 1 ? "suggestion" : "suggestions"}. They are optional: you decide.`}
        </p>
      </div>

      {suggestions.length > 0 && (
        <div>
          <Heading>Skills your description mentions</Heading>
          <ul className="space-y-2">
            {suggestions.map(({ skill }) => (
              <li key={skill} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="bg-mark text-mark-foreground px-2 py-0.5 font-medium">
                  {skill}
                </span>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => onAddRequired(skill)}
                >
                  <Plus /> Required
                  <span className="sr-only"> skill {skill}</span>
                </Button>
                <Button type="button" size="xs" variant="outline" onClick={() => onAddNice(skill)}>
                  <Plus /> Nice to have
                  <span className="sr-only"> skill {skill}</span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {yearsInText !== null && (
        <div className="space-y-2 text-sm">
          <Heading>Years of experience</Heading>
          <p>
            The description mentions {yearsInText} {yearsInText === 1 ? "year" : "years"}, but the
            minimum below is different. The minimum drives 15% of the score.
          </p>
          <Button type="button" size="xs" variant="outline" onClick={() => onSetYears(yearsInText)}>
            Set the minimum to {yearsInText}
          </Button>
        </div>
      )}

      {notes.length > 0 && (
        <div>
          <Heading>Worth a look</Heading>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {notes.map((note) => (
              <li key={note.id}>{note.message}</li>
            ))}
          </ul>
        </div>
      )}

      {wording.length > 0 && (
        <div>
          <Heading>Wording that can put people off</Heading>
          <ul className="space-y-3 text-sm">
            {wording.map((item) => (
              <li key={item.found} className="space-y-0.5 border-l-2 pl-3">
                <p>
                  <span className="bg-mark text-mark-foreground px-1 font-medium">
                    {item.found}
                  </span>{" "}
                  <span className="text-muted-foreground">in &ldquo;{item.context}&rdquo;</span>
                </p>
                <p>{item.why}</p>
                <p className="text-muted-foreground">Instead: {item.instead}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-muted-foreground text-xs">
        These are simple checks made on this page; nothing is sent anywhere. They can be wrong and
        are not legal advice.
      </p>
    </section>
  );
}
