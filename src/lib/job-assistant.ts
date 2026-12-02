import { skillMatcher } from "@/lib/evidence";
import { skillKey, uniqueSkills } from "@/lib/skills";

// Checks run on the page, in plain code, as the manager writes. Nothing is sent anywhere
// and nothing blocks saving: they are suggestions, and the manager decides. They are
// simple rules and can be wrong, and they are not legal advice.

/** Skills worth offering when a description names them. Names that are also ordinary
 * words ("Go", "Swift", "Excel", "Spark") are left out on purpose. */
const VOCABULARY = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "Kotlin",
  "C#",
  "C++",
  "PHP",
  "Ruby",
  "Scala",
  "React",
  "Next.js",
  "Vue",
  "Angular",
  "Svelte",
  "Node.js",
  "Express",
  "NestJS",
  "Django",
  "Flask",
  "FastAPI",
  "Spring Boot",
  "Laravel",
  "Ruby on Rails",
  ".NET",
  "React Native",
  "Flutter",
  "Tailwind CSS",
  "HTML",
  "CSS",
  "GraphQL",
  "REST",
  "gRPC",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Elasticsearch",
  "Prisma",
  "Docker",
  "Kubernetes",
  "Terraform",
  "AWS",
  "Azure",
  "GCP",
  "Linux",
  "Git",
  "CI/CD",
  "GitHub Actions",
  "Jenkins",
  "Kafka",
  "RabbitMQ",
  "Machine Learning",
  "Deep Learning",
  "TensorFlow",
  "PyTorch",
  "LangChain",
  "Pandas",
  "NumPy",
  "Data Analysis",
  "Tableau",
  "Power BI",
  "Figma",
  "Accessibility",
  "Testing",
  "Jest",
  "Playwright",
  "Cypress",
  "Agile",
  "Scrum",
  "Jira",
  "Project Management",
  "Product Management",
  "SEO",
  "Google Analytics",
  "Content Writing",
  "Copywriting",
  "Salesforce",
  "HubSpot",
  "Customer Support",
  "Accounting",
  "Financial Modelling",
  "Recruiting",
  "Photoshop",
  "Illustrator",
  "Photography",
  "Video Editing",
] as const;

const MAX_SUGGESTIONS = 8;
const MANY_REQUIRED = 10;
const SHORT_DESCRIPTION = 200;

export type JobDraft = {
  title: string;
  description: string;
  requiredSkills: readonly string[];
  niceToHaveSkills: readonly string[];
  minExperienceYears: number;
};

export type Suggestion = { skill: string; mentions: number };

export type WordingFinding = {
  /** The words as written in the description. */
  found: string;
  /** The text around them, for context. */
  context: string;
  why: string;
  instead: string;
};

export type Note = { id: string; message: string };

export type JobReview = {
  suggestions: Suggestion[];
  wording: WordingFinding[];
  notes: Note[];
  /** A number of years the description asks for, when it differs from the minimum. */
  yearsInText: number | null;
};

type WordingRule = { pattern: RegExp; why: string; instead: string };

const WORDING: WordingRule[] = [
  {
    pattern: /\b(young|youthful|energetic|high[- ]energy)\b/i,
    why: "Describes the person, and can read as a preference for younger people.",
    instead: "Describe the pace and the work, for example 'a fast-moving team'.",
  },
  {
    pattern: /\bdigital natives?\b/i,
    why: "Implies an age. Many people of every age are fluent with technology.",
    instead: "Name the tools and skills you need.",
  },
  {
    pattern: /\b(recent (college |university )?graduates?|new grads?)\b/i,
    why: "Can put off experienced applicants and career changers.",
    instead: "If it is a graduate or internship role, say so and give the eligibility.",
  },
  {
    pattern: /\b(rock ?stars?|ninjas?|gurus?|wizards?)\b/i,
    why: "Slang that puts some applicants off and says little about the skills.",
    instead: "Say what the person will do and which skills it takes.",
  },
  {
    pattern: /\b(aggressive|dominant|ruthless|competitive nature)\b/i,
    why: "Words like these are often read as masculine-coded and can discourage applicants.",
    instead: "Describe the behaviour you need, such as 'takes ownership of results'.",
  },
  {
    pattern: /\bnative (english |hindi |)speakers?\b/i,
    why: "Rules out people who are fluent but learned the language later.",
    instead: "State the level needed, for example 'fluent English'.",
  },
  {
    pattern: /\b(he\/she|s\/he|his\/her|him\/her|he|him|his)\b/i,
    why: "Assumes a gender for the person you hire.",
    instead: "Use 'they' or 'you'.",
  },
  {
    pattern: /\b(manpower|salesman|chairman|foreman|workmanship|man-hours?)\b/i,
    why: "Gendered terms for roles and work.",
    instead: "Use 'workforce', 'salesperson', 'chair', 'supervisor' or 'craftsmanship'.",
  },
  {
    pattern: /\b(guys|gals)\b/i,
    why: "Addresses people by gender.",
    instead: "Use 'team' or 'everyone'.",
  },
  {
    pattern: /\bculture fit\b/i,
    why: "Can favour people who resemble the current team.",
    instead: "Describe the values and working style you mean, or 'adds to our culture'.",
  },
  {
    pattern: /\b(physically (fit|strong)|able-bodied|must be able to lift)\b/i,
    why: "Can exclude people with disabilities. Only say it if it is essential.",
    instead: "State the real requirement, for example 'lift up to 10 kg, with adjustments'.",
  },
];

const YEARS = /\b(\d{1,2})\s*\+?\s*(?:or more\s+)?years?\b/gi;

/** Skills the description names that are not yet in either list, most mentioned first. */
function suggestSkills(draft: JobDraft): Suggestion[] {
  const known = new Set([...draft.requiredSkills, ...draft.niceToHaveSkills].map(skillKey));
  const text = `${draft.title}\n${draft.description}`;
  const found = VOCABULARY.flatMap((skill) => {
    if (known.has(skillKey(skill))) return [];
    const test = skillMatcher(skill);
    const mentions = text.split(/\n/).filter((line) => test(line)).length;
    return mentions > 0 ? [{ skill, mentions }] : [];
  });
  // A longer name wins over its parts: "React Native" over "React".
  return found
    .filter((item) => !found.some((other) => other !== item && other.skill.includes(item.skill)))
    .sort((a, b) => b.mentions - a.mentions || a.skill.localeCompare(b.skill))
    .slice(0, MAX_SUGGESTIONS);
}

function wordingFindings(description: string): WordingFinding[] {
  return WORDING.flatMap((rule) => {
    const match = rule.pattern.exec(description);
    if (!match) return [];
    const start = Math.max(0, match.index - 30);
    const end = Math.min(description.length, match.index + match[0].length + 30);
    const context = `${start > 0 ? "..." : ""}${description.slice(start, end).replace(/\s+/g, " ")}${
      end < description.length ? "..." : ""
    }`;
    return [{ found: match[0], context, why: rule.why, instead: rule.instead }];
  });
}

function yearsMentioned(description: string): number | null {
  const years = [...description.matchAll(YEARS)].map((match) => Number(match[1]));
  return years.length ? Math.max(...years) : null;
}

export function reviewJob(draft: JobDraft): JobReview {
  const required = uniqueSkills(draft.requiredSkills);
  const description = draft.description.trim();
  const notes: Note[] = [];

  if (description.length > 0 && description.length < SHORT_DESCRIPTION) {
    notes.push({
      id: "short",
      message:
        "The description is short. Candidates and the ranking both do better with the day-to-day work, the team and what success looks like.",
    });
  }
  if (required.length > MANY_REQUIRED) {
    notes.push({
      id: "many",
      message: `${required.length} required skills is a lot. Every missing one lowers a candidate's score, so move the ones that can be learned to nice-to-have.`,
    });
  }
  if (description.length >= SHORT_DESCRIPTION) {
    const unmentioned = required.filter(
      (skill) => !description.split(/\n/).some((line) => skillMatcher(skill)(line)),
    );
    if (unmentioned.length > 0 && unmentioned.length <= 5) {
      notes.push({
        id: "unmentioned",
        message: `Required but never mentioned in the description: ${unmentioned.join(", ")}. Say how they are used, so candidates understand why.`,
      });
    }
  }
  if (draft.minExperienceYears >= 8) {
    notes.push({
      id: "senior",
      message: `A minimum of ${draft.minExperienceYears} years removes many strong candidates. Keep it only if it truly is necessary.`,
    });
  }

  const inText = yearsMentioned(description);
  return {
    suggestions: suggestSkills(draft),
    wording: wordingFindings(description),
    notes,
    yearsInText: inText !== null && inText !== draft.minExperienceYears ? inText : null,
  };
}
