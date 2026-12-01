"use client";

import { Check, CircleHelp, Minus, TriangleAlert } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { getResumeEvidence, type ResumeEvidence } from "@/actions/evidence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EVIDENCE_NOTES, type EvidenceStatus } from "@/lib/evidence";
import { cn } from "@/lib/utils";

type State =
  { phase: "loading" } | { phase: "failed" } | { phase: "ready"; evidence: ResumeEvidence };

type Value = {
  state: State;
  /** The required skills known before the resume text arrives. */
  skills: { skill: string; matched: boolean }[];
  selected: string | null;
  select: (skill: string) => void;
};

const EvidenceContext = createContext<Value | null>(null);

function useEvidence(): Value {
  const value = useContext(EvidenceContext);
  if (!value) throw new Error("EvidenceProvider is missing");
  return value;
}

/**
 * Reads the resume text once the page is up and shares it between the skill list and the
 * text panel, so choosing a skill highlights its lines.
 */
export function EvidenceProvider({
  applicationId,
  masked,
  skills,
  children,
}: {
  applicationId: string;
  /** Changes when blind review is switched, so text read earlier is dropped. */
  masked: boolean;
  skills: { skill: string; matched: boolean }[];
  children: ReactNode;
}) {
  // The answer is remembered together with what it was asked for. When blind review is
  // switched, or another applicant opens, the old answer no longer matches and is ignored.
  const key = `${applicationId}:${masked}`;
  const [loaded, setLoaded] = useState<{ key: string; state: State; first: string | null } | null>(
    null,
  );
  const [choice, setChoice] = useState<{ key: string; skill: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const settle = (state: State, first: string | null = null) => {
      if (!cancelled) setLoaded({ key, state, first });
    };
    getResumeEvidence(applicationId)
      .then((result) => {
        if (!result.ok) return settle({ phase: "failed" });
        // Start with a skill that has something to show.
        const first = result.data.skills.find((item) => item.lines.length > 0)?.skill ?? null;
        settle({ phase: "ready", evidence: result.data }, first);
      })
      .catch(() => settle({ phase: "failed" }));
    return () => {
      cancelled = true;
    };
  }, [applicationId, key]);

  const current = loaded?.key === key ? loaded : null;
  const state: State = current?.state ?? { phase: "loading" };
  const selected = choice?.key === key ? choice.skill : (current?.first ?? null);

  return (
    <EvidenceContext
      value={{ state, skills, selected, select: (skill) => setChoice({ key, skill }) }}
    >
      {children}
    </EvidenceContext>
  );
}

const CHIP: Record<EvidenceStatus, { icon: typeof Check; className: string; word: string }> = {
  found: { icon: Check, className: "border-primary bg-primary/10", word: "found" },
  unverified: {
    icon: CircleHelp,
    className: "border-amber-ink border-dashed",
    word: "not seen in the text",
  },
  mentioned: {
    icon: TriangleAlert,
    className: "border-primary border-dashed",
    word: "mentioned, not in the analysis",
  },
  absent: {
    icon: Minus,
    className: "border-destructive border-dashed text-destructive",
    word: "absent",
  },
};

/** The required skills. Choosing one highlights where the resume mentions it. */
export function EvidenceSkills() {
  const { state, skills, selected, select } = useEvidence();
  const evidence = state.phase === "ready" ? state.evidence : null;

  const items = skills.map(({ skill, matched }) => {
    const found = evidence?.skills.find((item) => item.skill === skill);
    // Before the text arrives, fall back to what the analysis said.
    const status: EvidenceStatus = found?.status ?? (matched ? "found" : "absent");
    return { skill, status, count: found?.lines.length ?? 0 };
  });
  const current = items.find((item) => item.skill === selected);

  if (items.length === 0) return <span className="text-muted-foreground text-xs">None</span>;

  return (
    <div className="space-y-2">
      <ul aria-label="Required skills" className="flex flex-wrap gap-1.5">
        {items.map(({ skill, status }) => {
          const style = CHIP[status];
          const Icon = style.icon;
          return (
            <li key={skill}>
              <button
                type="button"
                aria-pressed={skill === selected}
                onClick={() => select(skill)}
                className={cn(
                  "focus-visible:ring-ring/50 inline-flex min-h-7 items-center gap-1 border px-2 text-xs font-medium outline-none focus-visible:ring-2",
                  style.className,
                  skill === selected && "bg-mark text-mark-foreground border-solid",
                )}
              >
                <Icon className="size-3" aria-hidden />
                {skill}
                <span className="sr-only"> ({style.word})</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="text-muted-foreground min-h-8 text-xs">
        {state.phase === "loading" && "Reading the resume text..."}
        {state.phase === "failed" && "The resume text could not be read."}
        {evidence &&
          !evidence.available &&
          "This resume has no text to search, for example a scan."}
        {evidence && evidence.available && current && EVIDENCE_NOTES[current.status]}
      </p>
    </div>
  );
}

/** The resume's own lines, with the ones that mention the chosen skill highlighted. */
export function EvidenceDocument() {
  const { state, selected } = useEvidence();
  const box = useRef<HTMLDivElement>(null);
  const evidence = state.phase === "ready" ? state.evidence : null;
  const hits = new Set(evidence?.skills.find((item) => item.skill === selected)?.lines ?? []);
  const firstHit = hits.size ? Math.min(...hits) : null;

  // Scroll inside the panel only, so the page itself does not jump.
  useEffect(() => {
    if (firstHit === null || !box.current) return;
    const line = box.current.querySelector<HTMLElement>(`[data-line="${firstHit}"]`);
    if (line) box.current.scrollTo({ top: Math.max(0, line.offsetTop - 48), behavior: "smooth" });
  }, [firstHit, selected]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Resume text</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {state.phase === "loading" && (
          <div role="status" aria-label="Reading the resume text" className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
        {state.phase === "failed" && (
          <p className="text-muted-foreground text-sm">
            The resume text could not be read. The original file is below.
          </p>
        )}
        {evidence && !evidence.available && (
          <p className="text-muted-foreground text-sm">
            There is no selectable text in this file, so nothing can be highlighted. Open the
            original to read it.
          </p>
        )}
        {evidence?.available && (
          <>
            {evidence.partial && (
              <p className="text-muted-foreground text-xs">
                Blind review is on, so only the lines that mention the required skills are shown,
                without names or contact details.
              </p>
            )}
            {evidence.lines.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                None of the required skills appear in the resume text.
              </p>
            ) : (
              <div ref={box} className="bg-muted/40 relative max-h-96 overflow-y-auto border p-3">
                <ol className="space-y-1 font-mono text-[0.8rem] leading-relaxed">
                  {evidence.lines.map((line) => (
                    <li key={line.n} data-line={line.n} className="flex gap-3">
                      <span aria-hidden className="text-muted-foreground w-7 shrink-0 text-right">
                        {line.n}
                      </span>
                      <span
                        className={cn(
                          "px-1 break-words",
                          hits.has(line.n) && "bg-mark text-mark-foreground",
                        )}
                      >
                        {hits.has(line.n) && <span className="sr-only">Mentions {selected}: </span>}
                        {line.text}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <p className="text-muted-foreground text-xs">
              Highlights show where a skill is mentioned, not how well the person knows it.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
