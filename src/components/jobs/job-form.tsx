"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { createJob, updateJob } from "@/actions/jobs";
import { JobAssistant } from "@/components/jobs/job-assistant";
import { SkillInput, type SkillInputHandle } from "@/components/jobs/skill-input";
import { Field } from "@/components/shared/field";
import { NativeSelect } from "@/components/shared/native-select";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from "@/lib/format";
import { reviewJob } from "@/lib/job-assistant";
import { parseSkillInput } from "@/lib/skills";

export type JobFormValues = {
  title: string;
  description: string;
  location: string;
  workMode: string;
  employmentType: string;
  requiredSkills: string;
  niceToHaveSkills: string;
  minExperienceYears: number;
};

const EMPTY: JobFormValues = {
  title: "",
  description: "",
  location: "",
  workMode: "HYBRID",
  employmentType: "FULL_TIME",
  requiredSkills: "",
  niceToHaveSkills: "",
  minExperienceYears: 0,
};

export function JobForm({ jobId, values = EMPTY }: { jobId?: string; values?: JobFormValues }) {
  const router = useRouter();
  const { pending, fieldErrors, run } = useServerAction();
  const [intent, setIntent] = useState<"draft" | "publish">("draft");
  // The fields stay uncontrolled; these copies only feed the suggestions below them.
  const [title, setTitle] = useState(values.title);
  const [description, setDescription] = useState(values.description);
  const [years, setYears] = useState(String(values.minExperienceYears));
  const [required, setRequired] = useState(() => parseSkillInput(values.requiredSkills));
  const [nice, setNice] = useState(() => parseSkillInput(values.niceToHaveSkills));
  const requiredInput = useRef<SkillInputHandle>(null);
  const niceInput = useRef<SkillInputHandle>(null);

  // Typing stays smooth: the checks run a moment behind the keys.
  const draft = useDeferredValue({ title, description, required, nice, years });
  const review = useMemo(
    () =>
      reviewJob({
        title: draft.title,
        description: draft.description,
        requiredSkills: draft.required,
        niceToHaveSkills: draft.nice,
        minExperienceYears: Number(draft.years) || 0,
      }),
    [draft],
  );

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const publish = submitter instanceof HTMLButtonElement && submitter.value === "publish";
    setIntent(publish ? "publish" : "draft");
    const input = Object.fromEntries(new FormData(event.currentTarget));

    if (jobId) {
      run(() => updateJob(jobId, input));
    } else {
      run(
        () => createJob(input, publish),
        // A published job is finished: back to the list. A draft stays open for editing.
        ({ jobId: createdId }) =>
          router.push(publish ? "/manager/jobs" : `/manager/jobs/${createdId}`),
      );
    }
  }

  const invalid = (name: string) => (fieldErrors[name] ? true : undefined);

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field id="title" label="Job title" errors={fieldErrors.title} className="sm:col-span-2">
        <Input
          id="title"
          name="title"
          defaultValue={values.title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          required
          aria-invalid={invalid("title")}
        />
      </Field>
      <Field
        id="description"
        label="Description"
        errors={fieldErrors.description}
        className="sm:col-span-2"
      >
        <Textarea
          id="description"
          name="description"
          defaultValue={values.description}
          onChange={(event) => setDescription(event.target.value)}
          rows={10}
          maxLength={8000}
          required
          aria-invalid={invalid("description")}
        />
      </Field>
      <Field id="workMode" label="Work mode" errors={fieldErrors.workMode}>
        <NativeSelect id="workMode" name="workMode" defaultValue={values.workMode}>
          {Object.entries(WORK_MODE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="employmentType" label="Employment type" errors={fieldErrors.employmentType}>
        <NativeSelect
          id="employmentType"
          name="employmentType"
          defaultValue={values.employmentType}
        >
          {Object.entries(EMPLOYMENT_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="location" label="Location" optional errors={fieldErrors.location}>
        <Input id="location" name="location" defaultValue={values.location} maxLength={120} />
      </Field>
      <Field
        id="minExperienceYears"
        label="Minimum experience (years)"
        errors={fieldErrors.minExperienceYears}
      >
        <Input
          id="minExperienceYears"
          name="minExperienceYears"
          type="number"
          min={0}
          max={40}
          value={years}
          onChange={(event) => setYears(event.target.value)}
          required
        />
      </Field>
      <Field
        id="requiredSkills"
        label="Required skills"
        hint="Type a skill, then press Enter or comma. These drive 35% of the ranking."
        errors={fieldErrors.requiredSkills}
        className="sm:col-span-2"
      >
        <SkillInput
          ref={requiredInput}
          onChange={setRequired}
          id="requiredSkills"
          name="requiredSkills"
          defaultValue={values.requiredSkills}
          placeholder="TypeScript, React, PostgreSQL"
          invalid={invalid("requiredSkills")}
          emptyNote="With no required skills, every candidate gets full marks for skills."
        />
      </Field>
      <Field
        id="niceToHaveSkills"
        label="Nice-to-have skills"
        optional
        hint="A small bonus on the skills score."
        errors={fieldErrors.niceToHaveSkills}
        className="sm:col-span-2"
      >
        <SkillInput
          ref={niceInput}
          onChange={setNice}
          id="niceToHaveSkills"
          name="niceToHaveSkills"
          defaultValue={values.niceToHaveSkills}
          placeholder="Docker, AWS"
          invalid={invalid("niceToHaveSkills")}
        />
      </Field>

      <JobAssistant
        review={review}
        onAddRequired={(skill) => requiredInput.current?.add(skill)}
        onAddNice={(skill) => niceInput.current?.add(skill)}
        onSetYears={(value) => setYears(String(value))}
      />

      <div className="flex flex-wrap gap-2 sm:col-span-2">
        {jobId ? (
          <SubmitButton pending={pending}>Save changes</SubmitButton>
        ) : (
          <>
            <SubmitButton
              pending={pending && intent === "publish"}
              disabled={pending}
              value="publish"
            >
              Publish job
            </SubmitButton>
            <SubmitButton
              pending={pending && intent === "draft"}
              disabled={pending}
              value="draft"
              variant="outline"
            >
              Save as draft
            </SubmitButton>
          </>
        )}
      </div>
    </form>
  );
}
