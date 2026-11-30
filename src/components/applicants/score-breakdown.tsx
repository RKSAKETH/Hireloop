import { ScoreBadge } from "@/components/shared/status-badges";
import { formatPercent } from "@/lib/format";
import { RANKING_CONFIG } from "@/lib/ranking";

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
      value: similarity,
      weight: weights.similarity,
      note: `Meaning match between the job and the resume, rescaled from the ${band.floor}-${band.ceil} cosine range.`,
    },
    {
      label: "Skills",
      value: skills,
      weight: weights.skills,
      note: "Share of required skills found, plus up to 10% for nice-to-have skills.",
    },
    {
      label: "Experience",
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
      <p className="flex items-center gap-3">
        <span className="text-4xl font-bold tabular-nums">{Math.round(overall)}</span>
        <span className="text-muted-foreground text-sm">out of 100</span>
        <ScoreBadge score={overall} />
      </p>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.label} className="space-y-1">
            <p className="flex flex-wrap justify-between gap-x-3 text-sm">
              <span className="font-medium">
                {row.label}{" "}
                <span className="text-muted-foreground font-normal">
                  (weight {formatPercent(row.weight)})
                </span>
              </span>
              <span className="tabular-nums">
                {formatPercent(row.value)} → {(row.value * row.weight * 100).toFixed(1)} points
              </span>
            </p>
            <div className="bg-muted h-2 overflow-hidden rounded-full" aria-hidden>
              <div className="bg-primary h-full" style={{ width: formatPercent(row.value) }} />
            </div>
            <p className="text-muted-foreground text-xs">{row.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
