"use client";

import { Briefcase, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createProfile } from "@/actions/profile";
import { ProfileFields } from "@/components/profile/profile-fields";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";

const ROLES = [
  {
    value: "CANDIDATE",
    title: "Candidate",
    description: "Browse jobs, apply with your resume and chat with hiring managers.",
    icon: UserRound,
  },
  {
    value: "MANAGER",
    title: "Hiring Manager",
    description: "Post jobs, review ranked applicants and invite them to interview.",
    icon: Briefcase,
  },
] as const;

type RoleValue = (typeof ROLES)[number]["value"];

export function OnboardingForm({
  suggestedName,
  next,
}: {
  suggestedName: string;
  next: string | null;
}) {
  const router = useRouter();
  const [role, setRole] = useState<RoleValue | null>(null);
  const { pending, fieldErrors, run } = useServerAction();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(event.currentTarget));
    run(
      () => createProfile(input, next),
      ({ redirectTo }) => router.replace(redirectTo),
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <fieldset>
        <legend className="mb-3 text-sm font-medium">
          How will you use HireLoop? This cannot be changed later.
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ROLES.map(({ value, title, description, icon: Icon }) => (
            <label
              key={value}
              className="hover:border-primary/60 has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-ring/50 flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-colors has-focus-visible:ring-3"
            >
              <span className="flex items-center justify-between">
                <Icon className="text-primary size-6" aria-hidden />
                <input
                  type="radio"
                  name="role"
                  value={value}
                  checked={role === value}
                  onChange={() => setRole(value)}
                  required
                  className="accent-primary size-4"
                />
              </span>
              <span className="font-semibold">{title}</span>
              <span className="text-muted-foreground text-sm">{description}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {role && (
        // `key` resets the inputs when the role changes.
        <ProfileFields
          key={role}
          role={role}
          defaults={{ fullName: suggestedName }}
          errors={fieldErrors}
        />
      )}

      <SubmitButton pending={pending} disabled={!role} size="lg" className="w-full">
        Create profile
      </SubmitButton>
    </form>
  );
}
