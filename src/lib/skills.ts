// Skill names are compared by a normalized "key" so that "Node", "NodeJS" and
// "node.js" count as the same skill.

/** Compact key (no spaces or dots) -> canonical name. */
const ALIASES: Readonly<Record<string, string>> = {
  js: "javascript",
  ecmascript: "javascript",
  ts: "typescript",
  node: "node.js",
  nodejs: "node.js",
  reactjs: "react",
  nextjs: "next.js",
  vuejs: "vue",
  angularjs: "angular",
  expressjs: "express",
  nestjs: "nest.js",
  postgres: "postgresql",
  psql: "postgresql",
  mongo: "mongodb",
  k8s: "kubernetes",
  golang: "go",
  py: "python",
  python3: "python",
  amazonwebservices: "aws",
  googlecloud: "gcp",
  googlecloudplatform: "gcp",
  cicd: "ci/cd",
  restapi: "rest",
  restapis: "rest",
  restful: "rest",
  restfulapi: "rest",
  restfulapis: "rest",
  tailwind: "tailwind css",
  tailwindcss: "tailwind css",
  csharp: "c#",
  cpp: "c++",
  dotnet: ".net",
  ml: "machine learning",
  sklearn: "scikit learn",
  html5: "html",
  css3: "css",
};

/** Lowercase, trim and strip punctuation, keeping the characters in "c++", "c#" and "node.js". */
function clean(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#.\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "")
    .trim();
}

function compact(value: string): string {
  // A leading dot is meaningful (".net" is not "net").
  return value.replace(/^\./, "dot").replace(/[\s.]/g, "");
}

/** Canonical lowercase name, or an empty string if nothing meaningful is left. */
export function normalizeSkill(raw: string): string {
  const cleaned = clean(raw);
  return ALIASES[compact(cleaned)] ?? cleaned;
}

/** The canonical name, every known alias of it and the name as typed, lowercase. */
export function skillVariants(raw: string): string[] {
  const canonical = normalizeSkill(raw);
  if (!canonical) return [];
  const aliases = Object.entries(ALIASES)
    .filter(([, target]) => target === canonical)
    .map(([alias]) => alias);
  return [...new Set([canonical, clean(raw), ...aliases])].filter(Boolean);
}

/** Comparison key: two spellings of one skill produce the same key. */
export function skillKey(raw: string): string {
  return compact(normalizeSkill(raw));
}

/** Removes empty entries and different spellings of the same skill, keeping the first. */
export function uniqueSkills(skills: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const skill of skills) {
    const label = skill.trim();
    const key = skillKey(label);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(label);
  }
  return result;
}

// Not spaces or "/", which are part of names such as "machine learning" and "CI/CD".
export const SKILL_SEPARATORS = /[,;|\t\n\r•]+/;
const LIST_MARKER = /^\s*(?:\d{1,2}[.)]\s+|[-*–·▪‣◦]\s*)+/;
export const MAX_SKILL_LENGTH = 50;
// Joining words left over from "Swift, or Kotlin" are not part of the skill.
const LEADING_JOINER = /^(?:and|or|&)\s+/i;
// A closing full stop is punctuation; a leading dot, as in ".NET", is kept.
const TRAILING_STOP = /[.\s]+$/;

/**
 * Splits on separators, except inside brackets, so "Assistants (Copilot, Claude)" stays
 * together. `open` is true when a bracket on the last line is still waiting to close.
 */
export function splitSkillText(value: string): { parts: string[]; open: boolean } {
  const parts: string[] = [];
  let current = "";
  let depth = 0;
  for (const char of value) {
    const lineBreak = char === "\n" || char === "\r";
    if (char === "(" || char === "[") depth += 1;
    else if (char === ")" || char === "]") depth = Math.max(0, depth - 1);
    if (lineBreak || (depth === 0 && SKILL_SEPARATORS.test(char))) {
      parts.push(current);
      current = "";
      depth = 0;
    } else {
      current += char;
    }
  }
  parts.push(current);
  return { parts, open: depth > 0 };
}

/** Turns typed or pasted text into a clean list of skills. */
export function parseSkillInput(value: string): string[] {
  const parts = value.split(/[\r\n]+/).flatMap((line) => {
    const split = splitSkillText(line);
    // A bracket that never closes must not swallow the rest of the list.
    return split.open ? line.split(SKILL_SEPARATORS) : split.parts;
  });
  return uniqueSkills(
    parts.map((part) =>
      part.replace(LIST_MARKER, "").trim().replace(LEADING_JOINER, "").replace(TRAILING_STOP, ""),
    ),
  );
}

/** Why a skill is unlikely to match what resumes say, or null if it looks fine. */
export function skillWarning(skill: string): string | null {
  if (skill.length > MAX_SKILL_LENGTH) {
    return `Too long: keep each skill under ${MAX_SKILL_LENGTH} characters.`;
  }
  if (/\b(years?|yrs?)\b/i.test(skill)) {
    return "Put years in Minimum experience, and keep only the skill name here.";
  }
  if (/[()]/.test(skill)) return "Details in brackets stop this from matching.";
  if (/ and | or | & /i.test(skill) || /[^/\s]{4,}\/[^/\s]{4,}/.test(skill)) {
    return "This looks like more than one skill. Add them separately.";
  }
  if (skill.trim().split(/\s+/).length > 3 || /\b(works|preferred|a plus|etc)\b/i.test(skill)) {
    return "This looks like a sentence. Use a short skill name.";
  }
  return null;
}

/** Splits `wanted` into the skills the candidate has and the ones they lack. */
export function matchSkills(
  wanted: readonly string[],
  candidate: readonly string[],
): { matched: string[]; missing: string[] } {
  const have = new Set(candidate.map(skillKey).filter(Boolean));
  const matched: string[] = [];
  const missing: string[] = [];
  for (const skill of uniqueSkills(wanted)) {
    (have.has(skillKey(skill)) ? matched : missing).push(skill);
  }
  return { matched, missing };
}
