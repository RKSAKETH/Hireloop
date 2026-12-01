import { normalizeSkill, skillVariants } from "@/lib/skills";

// Evidence is found by reading the resume's own words. No AI is involved, so a line shown
// here is always a line the resume really contains. It shows where a skill is mentioned,
// not how well the person knows it.

export type ResumeLine = { n: number; text: string };

export type EvidenceStatus =
  /** The AI listed the skill and the resume mentions it. */
  | "found"
  /** The AI listed the skill but the resume text never mentions it. */
  | "unverified"
  /** The AI did not list the skill but the resume does mention it. */
  | "mentioned"
  /** Neither the AI nor the text has it. */
  | "absent";

export type SkillEvidence = { skill: string; status: EvidenceStatus; lines: number[] };

const MAX_LINE_LENGTH = 320;
const MAX_LINES = 400;

/** The resume as numbered lines. Very long lines are broken at sentence ends. */
export function toLines(text: string): ResumeLine[] {
  const pieces = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .flatMap((line) =>
      line.length <= MAX_LINE_LENGTH
        ? [line]
        : (line.match(/[^.!?]+[.!?]*\s*/g) ?? [line]).map((part) => part.trim()).filter(Boolean),
    )
    .slice(0, MAX_LINES);
  return pieces.map((line, index) => ({ n: index + 1, text: line }));
}

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

// Not part of a longer word or name: "Java" must not match "JavaScript", and "C" must not
// match "C++".
const BEFORE = String.raw`(?<![\p{L}\p{N}+#.])`;
const AFTER = String.raw`(?![\p{L}\p{N}+#])`;

/** A pattern for one spelling. "Next.js", "NextJS" and "next js" all match "next.js". */
function patternFor(term: string, caseSensitive: boolean): RegExp {
  const leadingDot = term.startsWith(".");
  const parts = term
    .replace(/^\./, "")
    .split(/[\s.-]+/)
    .filter(Boolean);
  const body = (leadingDot ? String.raw`\.` : "") + parts.map(escape).join(String.raw`[\s.-]?`);
  return new RegExp(`${BEFORE}${body}${AFTER}`, caseSensitive ? "u" : "iu");
}

/** One test for a skill, covering its aliases. Very short names must match exactly. */
export function skillMatcher(skill: string): (line: string) => boolean {
  const label = skill.trim();
  const canonical = normalizeSkill(label);
  const patterns = skillVariants(label)
    .filter((term) => term.length > 0)
    .map((term) => {
      const short = term.replace(/[^\p{L}\p{N}]/gu, "").length <= 2;
      // "Go", "R" and "AI" are also ordinary words or letters, so keep the case used.
      const exact = short && term === canonical ? label : term;
      return patternFor(exact, short);
    });
  return (line) => patterns.some((pattern) => pattern.test(line));
}

export function linesMentioning(skill: string, lines: readonly ResumeLine[]): number[] {
  const mentions = skillMatcher(skill);
  return lines.filter((line) => mentions(line.text)).map((line) => line.n);
}

export function findEvidence(
  required: readonly { skill: string; matched: boolean }[],
  lines: readonly ResumeLine[],
): SkillEvidence[] {
  return required.map(({ skill, matched }) => {
    const hits = linesMentioning(skill, lines);
    const status: EvidenceStatus = matched
      ? hits.length > 0
        ? "found"
        : "unverified"
      : hits.length > 0
        ? "mentioned"
        : "absent";
    return { skill, status, lines: hits };
  });
}

export const EVIDENCE_NOTES: Record<EvidenceStatus, string> = {
  found: "Mentioned in the resume. The lines are highlighted.",
  unverified:
    "The analysis lists this skill, but the resume text never names it. Check the original.",
  mentioned: "The analysis missed this, yet the resume mentions it. Check the highlighted lines.",
  absent: "Not mentioned anywhere in the resume text.",
};
