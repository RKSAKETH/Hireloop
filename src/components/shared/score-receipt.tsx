import { RANKING_CONFIG } from "@/lib/ranking";
import { cn } from "@/lib/utils";

export type ScoreParts = { similarity: number; skills: number; experience: number };

/** Points each component contributes to the 100 point score. Parts are 0 to 1. */
export function scorePoints(parts: ScoreParts): ScoreParts {
  const { weights } = RANKING_CONFIG;
  return {
    similarity: parts.similarity * weights.similarity * 100,
    skills: parts.skills * weights.skills * 100,
    experience: parts.experience * weights.experience * 100,
  };
}

/**
 * The score as one bar: how many of the 100 points came from similarity, skills and
 * experience. The lightness of the three segments differs, not only the hue.
 */
export function ScoreReceipt({ className, ...parts }: ScoreParts & { className?: string }) {
  const points = scorePoints(parts);
  const segments = [
    { key: "similarity", value: points.similarity, color: "bg-foreground" },
    { key: "skills", value: points.skills, color: "bg-primary" },
    { key: "experience", value: points.experience, color: "bg-amber-ink" },
  ];
  const label = segments
    .map((segment) => `${segment.key} ${segment.value.toFixed(1)} points`)
    .join(", ");

  return (
    <div
      role="img"
      aria-label={label}
      className={cn("border-foreground flex h-3.5 overflow-hidden border", className)}
    >
      {segments.map((segment) => (
        <span
          key={segment.key}
          className={cn("h-full motion-safe:transition-[width]", segment.color)}
          style={{ width: `${segment.value}%` }}
        />
      ))}
    </div>
  );
}
