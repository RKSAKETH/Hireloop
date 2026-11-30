import { toJobRelevantProfile } from "@/lib/ai/sanitize";
import type { ParsedProfile } from "@/lib/ai/schemas";

const MAX_CHARS = 8_000; // stays within the embedding model's input limit

function joinSections(sections: (string | null)[]): string {
  return sections.filter(Boolean).join("\n").slice(0, MAX_CHARS);
}

function section(label: string, items: string[]): string | null {
  return items.length ? `${label}: ${items.join("; ")}` : null;
}

export function buildJobEmbeddingText(job: {
  title: string;
  description: string;
  requiredSkills: string[];
  niceToHaveSkills: string[];
}): string {
  return joinSections([
    `Job title: ${job.title}`,
    section("Required skills", job.requiredSkills),
    section("Nice to have", job.niceToHaveSkills),
    `Description: ${job.description}`,
  ]);
}

/** Built from skills, experience, projects and education only. No personal details. */
export function buildResumeEmbeddingText(profile: ParsedProfile): string {
  const relevant = toJobRelevantProfile(profile);
  const present = (parts: (string | null)[]) => parts.filter(Boolean).join(" - ");

  return joinSections([
    section("Skills", relevant.skills),
    section(
      "Experience",
      relevant.experience.map((role) => present([role.title, role.highlights.join(" ")])),
    ),
    section(
      "Projects",
      relevant.projects.map((project) =>
        present([project.name, project.description, project.technologies.join(", ")]),
      ),
    ),
    section(
      "Education",
      relevant.education.map((entry) => present([entry.degree, entry.field])).filter(Boolean),
    ),
  ]);
}
