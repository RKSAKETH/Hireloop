import { PageSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageSkeleton />
    </div>
  );
}
