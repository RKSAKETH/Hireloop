"use client";

import { TriangleAlert, X } from "lucide-react";
import { useEffect, useImperativeHandle, useState, type Ref } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  parseSkillInput,
  SKILL_SEPARATORS,
  skillWarning,
  splitSkillText,
  uniqueSkills,
} from "@/lib/skills";

/**
 * Skills as removable chips, so the manager sees exactly what will be matched. A hidden
 * field carries the list, including anything still being typed, to the form.
 */
/** Lets the form add skills on the manager's behalf, for example from a suggestion. */
export type SkillInputHandle = { add: (skill: string) => void };

export function SkillInput({
  ref,
  onChange,
  id,
  name,
  defaultValue,
  placeholder,
  invalid,
  emptyNote,
}: {
  ref?: Ref<SkillInputHandle>;
  /** Called with the skills as they stand, so the form can check them against the text. */
  onChange?: (skills: string[]) => void;
  id: string;
  name: string;
  defaultValue: string;
  placeholder: string;
  invalid?: boolean;
  /** Shown while the list is empty, to explain what that means for ranking. */
  emptyNote?: string;
}) {
  const [skills, setSkills] = useState(() => parseSkillInput(defaultValue));
  const [draft, setDraft] = useState("");
  const [ignored, setIgnored] = useState<string | null>(null);

  useEffect(() => onChange?.(skills), [skills, onChange]);
  useImperativeHandle(ref, () => ({ add: (skill: string) => add(skill) }));

  function add(text: string) {
    if (!text.trim()) return;
    const found = parseSkillInput(text);
    setIgnored(found.length ? null : text.trim());
    setSkills((current) => uniqueSkills([...current, ...found]));
  }

  function type(value: string) {
    const { parts } = splitSkillText(value);
    if (parts.length < 2) {
      setDraft(value);
      return;
    }
    // Everything before the last separator is complete; the rest is still being typed.
    const rest = parts.pop() ?? "";
    add(parts.join(","));
    setDraft(rest.trimStart());
  }

  // What will be saved: the chips plus anything still being typed.
  const warnings = uniqueSkills([...skills, ...parseSkillInput(draft)]).flatMap((skill) => {
    const message = skillWarning(skill);
    return message ? [{ skill, message }] : [];
  });

  return (
    <div className="space-y-2">
      {/* Sent unparsed, so the server can refuse text that names no skill. */}
      <input
        type="hidden"
        name={name}
        value={[...skills, draft.trim()].filter(Boolean).join(", ")}
      />
      {skills.length > 0 && (
        <ul aria-label="Added skills" className="flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <li key={skill}>
              <Badge
                variant="secondary"
                className="h-auto gap-1 py-0.5 text-sm break-all whitespace-normal"
              >
                {skillWarning(skill) && <TriangleAlert className="text-amber-600" aria-hidden />}
                {skill}
                <button
                  type="button"
                  aria-label={`Remove ${skill}`}
                  className="hover:bg-muted-foreground/20 focus-visible:ring-ring/50 rounded-full p-0.5 outline-none focus-visible:ring-2"
                  onClick={() => setSkills((current) => current.filter((item) => item !== skill))}
                >
                  <X className="size-3" aria-hidden />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        value={draft}
        placeholder={placeholder}
        aria-invalid={invalid}
        autoComplete="off"
        onChange={(event) => type(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            // Enter adds the skill; it must never publish the job by accident.
            event.preventDefault();
            add(draft);
            setDraft("");
          } else if (event.key === "Backspace" && !draft) {
            setSkills((current) => current.slice(0, -1));
          }
        }}
        onPaste={(event) => {
          // A single-line field drops line breaks, so read the pasted text directly.
          const pasted = event.clipboardData.getData("text");
          if (!SKILL_SEPARATORS.test(pasted)) return;
          event.preventDefault();
          add(`${draft},${pasted}`);
          setDraft("");
        }}
      />
      <div role="status" className="space-y-1 text-xs">
        {warnings.map(({ skill, message }) => (
          <p key={skill} className="text-amber-700 dark:text-amber-300">
            <span className="font-medium">{skill}:</span> {message}
          </p>
        ))}
        {ignored && (
          <p className="text-amber-700 dark:text-amber-300">
            “{ignored}” was not added because it contains no skill name.
          </p>
        )}
        {emptyNote && skills.length === 0 && !draft.trim() && (
          <p className="text-muted-foreground">{emptyNote}</p>
        )}
      </div>
    </div>
  );
}
