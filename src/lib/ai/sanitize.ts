import type { ParsedProfile } from "@/lib/ai/schemas";

// Removes personal attributes before a profile is embedded or sent back to the model,
// so ranking and explanations cannot depend on who the person is.

const EMAIL = /[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+/g;
const URL_LIKE = /\b(?:https?:\/\/|www\.)\S+|\b(?:linkedin|github)\.com\/\S+/gi;
const PHONE_LIKE = /\+?\d[\d\s().-]{7,}\d/g;
const MIN_PHONE_DIGITS = 9; // "2019 - 2021" has eight digits and is kept

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redactText(value: string, fullName: string | null): string {
  let result = value
    .replace(EMAIL, "")
    .replace(URL_LIKE, "")
    .replace(PHONE_LIKE, (match) =>
      match.replace(/\D/g, "").length >= MIN_PHONE_DIGITS ? "" : match,
    );

  for (const part of fullName?.split(/\s+/) ?? []) {
    if (part.length < 3) continue;
    // \b does not understand accented letters, so use Unicode-aware boundaries.
    const pattern = new RegExp(`(?<!\\p{L})${escapeRegExp(part)}(?!\\p{L})`, "giu");
    result = result.replace(pattern, "");
  }
  return result.replace(/[ \t]{2,}/g, " ").trim();
}

/**
 * The job-relevant part of a profile. Name, contact details, location, links and
 * headline are dropped, and so are institution names and graduation years, which can
 * act as stand-ins for age or background.
 */
export function toJobRelevantProfile(profile: ParsedProfile) {
  const clean = (value: string) => redactText(value, profile.fullName);
  const cleanOptional = (value: string | null) => (value ? clean(value) : null);

  return {
    totalExperienceYears: profile.totalExperienceYears,
    skills: profile.skills.map(clean).filter(Boolean),
    experience: profile.experience.map((role) => ({
      title: cleanOptional(role.title),
      highlights: role.highlights.map(clean).filter(Boolean),
    })),
    projects: profile.projects.map((project) => ({
      name: cleanOptional(project.name),
      description: cleanOptional(project.description),
      technologies: project.technologies.map(clean).filter(Boolean),
    })),
    education: profile.education.map((entry) => ({
      degree: cleanOptional(entry.degree),
      field: cleanOptional(entry.field),
    })),
  };
}

export type JobRelevantProfile = ReturnType<typeof toJobRelevantProfile>;
