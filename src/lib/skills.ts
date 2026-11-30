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
