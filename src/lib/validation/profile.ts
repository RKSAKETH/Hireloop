import { z } from "zod";
import { parseCalLink } from "@/lib/cal";

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(2, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

// Optional inputs arrive as empty strings; store them as null.
const optional = <T extends z.ZodType<string, string>>(schema: T) =>
  z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : value))
    .pipe(schema.nullable())
    .default(null);

const profileUrl = (host: string, label: string) =>
  z.url({ protocol: /^https$/, error: `${label} must be an https URL` }).refine((value) => {
    const { hostname } = new URL(value);
    return hostname === host || hostname.endsWith(`.${host}`);
  }, `${label} must be a ${host} address`);

const phone = z.string().regex(/^\+?[\d\s()-]{6,20}$/, "Enter a valid phone number");

const calLink = z.string().refine((value) => parseCalLink(value) !== null, {
  error: "Enter a link like https://cal.com/your-name/30min",
});

const candidateFields = {
  fullName: requiredText("Full name", 100),
  headline: requiredText("Headline", 120),
  phone: optional(phone),
  linkedinUrl: optional(profileUrl("linkedin.com", "LinkedIn")),
  githubUrl: optional(profileUrl("github.com", "GitHub")),
};

const managerFields = {
  fullName: requiredText("Full name", 100),
  companyName: requiredText("Company name", 100),
  jobTitle: requiredText("Job title", 100),
  calLink: optional(calLink),
};

// zod drops unknown keys, so `role` and `email` can never be changed by an update.
export const candidateProfileSchema = z.object(candidateFields);
export const managerProfileSchema = z.object(managerFields);

export const onboardingSchema = z.discriminatedUnion(
  "role",
  [
    z.object({ role: z.literal("CANDIDATE"), ...candidateFields }),
    z.object({ role: z.literal("MANAGER"), ...managerFields }),
  ],
  { error: "Choose how you will use HireLoop" },
);
