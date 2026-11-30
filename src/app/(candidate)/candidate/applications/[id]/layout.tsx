import { requireRole } from "@/lib/auth";
import { assertCandidateOwnsApplication, orNotFound } from "@/lib/authz";

// Above loading.tsx, so a foreign or missing application gets a real 404 status.
export default async function ApplicationLayout({
  children,
  params,
}: LayoutProps<"/candidate/applications/[id]">) {
  const { id } = await params;
  const { user } = await requireRole("CANDIDATE");
  await orNotFound(assertCandidateOwnsApplication(user.id, id));
  return children;
}
