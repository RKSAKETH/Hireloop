import type { Metadata } from "next";
import { TalentSearch } from "@/components/applicants/talent-search";
import { PageHeader } from "@/components/shared/page-header";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Talent search" };
export const maxDuration = 30;

export default async function SearchPage() {
  await requireRole("MANAGER");
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Talent search"
        description="Search your own applicants in plain language. Results are ordered by meaning, not exact keywords, and are not a recommendation."
      />
      <TalentSearch />
    </div>
  );
}
