import { notFound } from "next/navigation";
import { getOpenJob } from "@/lib/public-jobs";

// Above loading.tsx, so a closed or unknown job gets a real 404 status.
export default async function PublicJobLayout({ children, params }: LayoutProps<"/jobs/[slug]">) {
  if (!(await getOpenJob((await params).slug))) notFound();
  return children;
}
