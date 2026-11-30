import { Field } from "@/components/shared/field";
import { Input } from "@/components/ui/input";
import type { FieldErrors } from "@/lib/action-result";

export type ProfileDefaults = {
  fullName?: string | null;
  headline?: string | null;
  phone?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  companyName?: string | null;
  jobTitle?: string | null;
  calLink?: string | null;
};

type InputSpec = {
  name: keyof ProfileDefaults;
  label: string;
  type?: string;
  placeholder?: string;
  hint?: string;
  optional?: boolean;
  maxLength?: number;
};

const FIELDS: Record<"CANDIDATE" | "MANAGER", InputSpec[]> = {
  CANDIDATE: [
    { name: "headline", label: "Headline", placeholder: "Frontend developer", maxLength: 120 },
    { name: "phone", label: "Phone", type: "tel", optional: true, maxLength: 20 },
    {
      name: "linkedinUrl",
      label: "LinkedIn",
      type: "url",
      placeholder: "https://www.linkedin.com/in/you",
      optional: true,
    },
    {
      name: "githubUrl",
      label: "GitHub",
      type: "url",
      placeholder: "https://github.com/you",
      optional: true,
    },
  ],
  MANAGER: [
    { name: "companyName", label: "Company name", maxLength: 100 },
    { name: "jobTitle", label: "Your job title", maxLength: 100 },
    {
      name: "calLink",
      label: "Cal.com booking link",
      type: "url",
      placeholder: "https://cal.com/your-name/30min",
      hint: "Needed before you can send an interview invite.",
      optional: true,
    },
  ],
};

export function ProfileFields({
  role,
  defaults,
  errors,
}: {
  role: "CANDIDATE" | "MANAGER";
  defaults: ProfileDefaults;
  errors: FieldErrors;
}) {
  const fields: InputSpec[] = [
    { name: "fullName", label: "Full name", maxLength: 100 },
    ...FIELDS[role],
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => (
        <Field
          key={field.name}
          id={field.name}
          label={field.label}
          hint={field.hint}
          optional={field.optional}
          errors={errors[field.name]}
          className={field.name === "fullName" || field.name === "calLink" ? "sm:col-span-2" : ""}
        >
          <Input
            id={field.name}
            name={field.name}
            type={field.type ?? "text"}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            required={!field.optional}
            defaultValue={defaults[field.name] ?? ""}
            aria-invalid={errors[field.name] ? true : undefined}
            aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
          />
        </Field>
      ))}
    </div>
  );
}
