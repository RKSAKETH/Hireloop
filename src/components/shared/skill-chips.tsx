import { Check, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function SkillList({
  skills,
  label,
  limit,
}: {
  skills: string[];
  label: string;
  limit?: number;
}) {
  if (skills.length === 0) return null;
  const visible = limit ? skills.slice(0, limit) : skills;
  return (
    <ul aria-label={label} className="flex flex-wrap gap-1.5">
      {visible.map((skill) => (
        <li key={skill}>
          <Badge variant="secondary">{skill}</Badge>
        </li>
      ))}
      {skills.length > visible.length && (
        <li>
          <Badge variant="ghost">+{skills.length - visible.length} more</Badge>
        </li>
      )}
    </ul>
  );
}

/** Matched skills are filled with a check; missing ones are outlined with a dash. */
export function MatchChips({
  matched,
  missing,
  limit,
}: {
  matched: string[];
  missing: string[];
  limit?: number;
}) {
  const chips = [
    ...matched.map((skill) => ({ skill, has: true })),
    ...missing.map((skill) => ({ skill, has: false })),
  ];
  if (chips.length === 0) return <span className="text-muted-foreground text-xs">None</span>;
  const visible = limit ? chips.slice(0, limit) : chips;

  return (
    <ul aria-label="Required skills" className="flex flex-wrap gap-1">
      {visible.map(({ skill, has }) => (
        <li key={skill}>
          <Badge variant={has ? "default" : "outline"}>
            {has ? <Check aria-hidden /> : <Minus aria-hidden />}
            {skill}
            <span className="sr-only">{has ? " (matched)" : " (missing)"}</span>
          </Badge>
        </li>
      ))}
      {chips.length > visible.length && (
        <li>
          <Badge variant="ghost">+{chips.length - visible.length} more</Badge>
        </li>
      )}
    </ul>
  );
}
