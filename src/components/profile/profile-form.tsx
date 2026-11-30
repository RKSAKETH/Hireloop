"use client";

import { updateCandidateProfile, updateManagerProfile } from "@/actions/profile";
import { ProfileFields, type ProfileDefaults } from "@/components/profile/profile-fields";
import { Field } from "@/components/shared/field";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { Input } from "@/components/ui/input";

export function ProfileForm({
  role,
  email,
  defaults,
}: {
  role: "CANDIDATE" | "MANAGER";
  email: string;
  defaults: ProfileDefaults;
}) {
  const { pending, fieldErrors, run } = useServerAction();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(event.currentTarget));
    run(() => (role === "MANAGER" ? updateManagerProfile(input) : updateCandidateProfile(input)));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id="email" label="Email" hint="Your email and role cannot be changed.">
        <Input id="email" value={email} readOnly disabled />
      </Field>
      <ProfileFields role={role} defaults={defaults} errors={fieldErrors} />
      <SubmitButton pending={pending}>Save changes</SubmitButton>
    </form>
  );
}
