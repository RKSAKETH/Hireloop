"use client";

import { useState } from "react";
import { ScoreReceipt, scorePoints } from "@/components/shared/score-receipt";
import { cn } from "@/lib/utils";

// Fictional people, scored with the same weights the app uses.
const SAMPLES = [
  {
    name: "Asha Raman",
    parts: { similarity: 0.84, skills: 0.8, experience: 1 },
    found: ["React", "TypeScript", "Next.js", "Accessibility"],
    missing: ["Testing"],
  },
  {
    name: "Mei Tanaka",
    parts: { similarity: 0.78, skills: 0.6, experience: 2 / 3 },
    found: ["React", "Accessibility", "Testing"],
    missing: ["TypeScript", "Next.js"],
  },
  {
    name: "Luis Herrera",
    parts: { similarity: 0.52, skills: 0.4, experience: 1 },
    found: ["React", "Testing"],
    missing: ["TypeScript", "Next.js", "Accessibility"],
  },
];

export function ScoreSample() {
  const [index, setIndex] = useState(0);
  const sample = SAMPLES[index];
  const points = scorePoints(sample.parts);
  const total = Math.round(points.similarity + points.skills + points.experience);
  const rows = [
    { label: "Similarity", color: "bg-foreground", value: points.similarity, max: 50 },
    { label: "Skills", color: "bg-primary", value: points.skills, max: 35 },
    { label: "Experience", color: "bg-amber-ink", value: points.experience, max: 15 },
  ];

  return (
    <section aria-label="Sample score" className="border-foreground bg-card border">
      <div role="group" aria-label="Sample applicant" className="flex flex-wrap border-b">
        {SAMPLES.map((item, position) => (
          <button
            key={item.name}
            type="button"
            aria-pressed={position === index}
            onClick={() => setIndex(position)}
            className="aria-pressed:bg-foreground aria-pressed:text-background hover:bg-muted min-h-12 flex-1 basis-40 border-r px-4 text-sm font-medium last:border-r-0"
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-5">
          <p className="text-muted-foreground font-mono text-xs">
            FICTIONAL SAMPLE · FRONTEND ENGINEER
          </p>
          <p className="flex items-baseline gap-3">
            <span className="font-serif text-8xl leading-none tabular-nums">{total}</span>
            <span className="text-muted-foreground">out of 100</span>
          </p>
          <ScoreReceipt {...sample.parts} className="h-5" />
          <dl className="grid grid-cols-[1fr_auto] gap-y-2 font-mono text-sm">
            {rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="flex items-center gap-2">
                  <span className={cn("size-2.5", row.color)} aria-hidden />
                  {row.label}
                </dt>
                <dd className="tabular-nums">
                  {row.value.toFixed(1)} / {row.max}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div
          aria-live="polite"
          className="space-y-5 border-t border-dashed pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
        >
          <div>
            <h3 className="mb-2 text-sm font-semibold">Found in the resume</h3>
            <ul className="flex flex-wrap gap-2">
              {sample.found.map((skill) => (
                <li key={skill} className="bg-mark text-mark-foreground px-2 py-1 text-sm">
                  {skill}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-destructive mb-2 text-sm font-semibold">Ask about</h3>
            <ul className="flex flex-wrap gap-2">
              {sample.missing.map((skill) => (
                <li
                  key={skill}
                  className="border-destructive text-destructive border border-dashed px-2 py-1 text-sm"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
