import { z } from "zod";
import { EmploymentType, JobStatus, WorkMode } from "@/generated/prisma/enums";
import { MAX_SKILL_LENGTH, parseSkillInput } from "@/lib/skills";

const MAX_SKILLS = 25;

// The form sends skills as one string. Text that yields no skill at all is refused:
// silently saving an empty list would give every candidate full marks for skills.
const skillList = z
  .string()
  .max(2000)
  .default("")
  .refine(
    (value) => !value.trim() || parseSkillInput(value).length > 0,
    "Enter skill names, such as React or SQL",
  )
  .transform(parseSkillInput)
  .refine((skills) => skills.length <= MAX_SKILLS, `List at most ${MAX_SKILLS} skills`)
  .refine(
    (skills) => skills.every((skill) => skill.length <= MAX_SKILL_LENGTH),
    `Each skill must be at most ${MAX_SKILL_LENGTH} characters`,
  );

export const jobInputSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  description: z
    .string()
    .trim()
    .min(30, "Describe the role in at least 30 characters")
    .max(8000, "Description must be at most 8000 characters"),
  location: z
    .string()
    .trim()
    .max(120)
    .default("")
    .transform((value) => value || null),
  workMode: z.enum(WorkMode, "Choose a work mode"),
  employmentType: z.enum(EmploymentType, "Choose an employment type"),
  requiredSkills: skillList,
  niceToHaveSkills: skillList,
  minExperienceYears: z.coerce
    .number("Enter a number of years")
    .int("Use whole years")
    .min(0, "Experience cannot be negative")
    .max(40, "Use a value up to 40")
    .default(0),
});

export const jobStatusSchema = z.enum(JobStatus);

export const PAGE_SIZE = 10;

// Invalid filter values in the URL are ignored instead of breaking the page.
export const jobSearchSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  mode: z.enum(WorkMode).optional().catch(undefined),
  type: z.enum(EmploymentType).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
