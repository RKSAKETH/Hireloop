import { SkillList } from "@/components/shared/skill-chips";
import type { ParsedProfile } from "@/lib/ai/schemas";

// All of this text came from a resume. React escapes it; links are shown as plain
// text so a resume cannot plant a clickable link.

function joined(parts: (string | null)[], separator = " · "): string {
  return parts.filter(Boolean).join(separator);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export function ProfileView({ profile }: { profile: ParsedProfile }) {
  return (
    <div className="space-y-5 text-sm break-words">
      <p className="text-muted-foreground">
        {joined([
          profile.headline,
          profile.location,
          `about ${profile.totalExperienceYears} years of experience`,
        ])}
      </p>
      {profile.summary && <p>{profile.summary}</p>}

      {profile.skills.length > 0 && (
        <Section title="Skills">
          <SkillList skills={profile.skills} label="Skills from the resume" />
        </Section>
      )}

      {profile.experience.length > 0 && (
        <Section title="Experience">
          <ul className="space-y-3">
            {profile.experience.map((role, index) => (
              <li key={index}>
                <p className="font-medium">{joined([role.title, role.company])}</p>
                <p className="text-muted-foreground text-xs">
                  {joined([role.startDate, role.endDate], " to ")}
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {role.highlights.map((highlight, position) => (
                    <li key={position}>{highlight}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {profile.projects.length > 0 && (
        <Section title="Projects">
          <ul className="space-y-2">
            {profile.projects.map((project, index) => (
              <li key={index}>
                <p className="font-medium">{project.name}</p>
                <p>{project.description}</p>
                <p className="text-muted-foreground text-xs">{project.technologies.join(", ")}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {profile.education.length > 0 && (
        <Section title="Education">
          <ul className="space-y-1">
            {profile.education.map((entry, index) => (
              <li key={index}>
                {joined([entry.degree, entry.field, entry.institution, entry.year])}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {profile.links.length > 0 && (
        <Section title="Links listed on the resume">
          <ul className="text-muted-foreground break-all">
            {profile.links.map((link, index) => (
              <li key={index}>{link}</li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
