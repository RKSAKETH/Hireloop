import { requireRole } from "@/lib/auth";
import { assertManagerOwnsApplication, orNotFound } from "@/lib/authz";

// Above loading.tsx, so a foreign or missing application gets a real 404 status.
export default async function ApplicationLayout({
  children,
  params,
}: LayoutProps<"/manager/applications/[id]">) {
  const { id } = await params;
  const { user } = await requireRole("MANAGER");
  await orNotFound(assertManagerOwnsApplication(user.id, id));
  return children;
}
