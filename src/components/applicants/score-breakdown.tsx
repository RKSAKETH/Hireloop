import { ScoreReceipt } from "@/components/shared/score-receipt";
import { ScoreBadge } from "@/components/shared/status-badges";
import { formatPercent } from "@/lib/format";
import { RANKING_CONFIG } from "@/lib/ranking";
import { cn } from "@/lib/utils";

/** Shows each component, its weight and its contribution, so any ranking can be explained. */
export function ScoreBreakdown({
  overall,
  similarity,
  skills,
  experience,
  minExperienceYears,
}: {
  overall: number;
  similarity: number;
  skills: number;
  experience: number;
  minExperienceYears: number;
}) {
  const { weights, similarity: band } = RANKING_CONFIG;
  const rows = [
    {
      label: "Similarity",
      color: "bg-foreground",
      value: similarity,
      weight: weights.similarity,
      note: `Meaning match between the job and the resume, rescaled from the ${band.floor}-${band.ceil} cosine range.`,
    },
    {
      label: "Skills",
      color: "bg-primary",
      value: skills,
      weight: weights.skills,
      note: "Share of required skills found, plus up to 10% for nice-to-have skills.",
    },
    {
      label: "Experience",
      color: "bg-amber-ink",
      value: experience,
      weight: weights.experience,
      note:
        minExperienceYears > 0
          ? `Years of experience against the ${minExperienceYears} year minimum.`
          : "Full marks: this job has no minimum experience.",
    },
  ];

  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-center gap-3">
        <span className="font-serif text-7xl leading-none tabular-nums">{Math.round(overall)}</span>
        <span className="text-muted-foreground text-sm">out of 100</span>
        <ScoreBadge score={overall} />
      </p>
      <ScoreReceipt similarity={similarity} skills={skills} experience={experience} />
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.label} className="space-y-1 py-2.5">
            <p className="flex justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium">
                <span className={cn("size-2.5", row.color)} aria-hidden />
                {row.label}
              </span>
              <span className="font-mono text-xs tabular-nums">
                {(row.value * row.weight * 100).toFixed(1)} / {Math.round(row.weight * 100)}
              </span>
            </p>
            <p className="text-muted-foreground text-xs">
              {formatPercent(row.value)} match. {row.note}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
