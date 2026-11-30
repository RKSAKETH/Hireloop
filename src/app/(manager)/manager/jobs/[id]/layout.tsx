import { requireRole } from "@/lib/auth";
import { assertManagerOwnsJob, orNotFound } from "@/lib/authz";

// This layout sits above loading.tsx, so the check finishes before anything streams
// and a foreign or missing job gets a real 404 status. Pages still check on their own.
export default async function JobLayout({ children, params }: LayoutProps<"/manager/jobs/[id]">) {
  const { id } = await params;
  const { user } = await requireRole("MANAGER");
  await orNotFound(assertManagerOwnsJob(user.id, id));
  return children;
}
