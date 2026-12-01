import Link from "next/link";
import { ScoreReceipt } from "@/components/shared/score-receipt";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { APPLICATION_STATUS_LABELS } from "@/lib/format";

export type RailApplicant = {
  id: string;
  status: ApplicationStatus;
  overallScore: number | null;
  similarityScore: number | null;
  skillScore: number | null;
  experienceScore: number | null;
  candidate: { fullName: string };
};

/** Everyone who applied to the same job, best score first. Hidden on small screens. */
export function ApplicantRail({
  applicants,
  currentId,
}: {
  applicants: RailApplicant[];
  currentId: string;
}) {
  return (
    <nav
      aria-label="Applicants for this job"
      className="bg-card hidden max-h-[calc(100vh-10rem)] self-start overflow-y-auto border xl:sticky xl:top-32 xl:block"
    >
      <p className="text-muted-foreground px-4 py-3 text-xs">
        {applicants.length} {applicants.length === 1 ? "applicant" : "applicants"}, by score
      </p>
      <ul>
        {applicants.map((applicant) => (
          <li key={applicant.id} className="border-t">
            <Link
              href={`/manager/applications/${applicant.id}`}
              aria-current={applicant.id === currentId ? "page" : undefined}
              className="hover:bg-muted aria-[current=page]:ring-foreground block space-y-2 px-4 py-3 aria-[current=page]:ring-2 aria-[current=page]:ring-inset"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-semibold">
                  {applicant.candidate.fullName}
                </span>
                <span className="font-serif text-2xl leading-none tabular-nums">
                  {applicant.overallScore === null ? "-" : Math.round(applicant.overallScore)}
                </span>
              </span>
              {applicant.overallScore !== null && (
                <ScoreReceipt
                  className="h-1.5 border-0"
                  similarity={applicant.similarityScore ?? 0}
                  skills={applicant.skillScore ?? 0}
                  experience={applicant.experienceScore ?? 0}
                />
              )}
              <span className="text-muted-foreground block text-xs">
                {APPLICATION_STATUS_LABELS[applicant.status]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
