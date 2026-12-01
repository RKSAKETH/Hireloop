import Link from "next/link";
import { BlindToggle } from "@/components/applicants/blind-toggle";
import { cn } from "@/lib/utils";

const VIEWS = [
  { view: "list", label: "List", path: "applicants" },
  { view: "board", label: "Board", path: "board" },
] as const;

/** Switches between the ways of looking at one job's applicants. */
export function JobViews({
  jobId,
  current,
  blind,
}: {
  jobId: string;
  current: "list" | "board" | "compare";
  blind: boolean;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Applicant views" className="border-foreground flex border">
        {VIEWS.map((item) => (
          <Link
            key={item.view}
            href={`/manager/jobs/${jobId}/${item.path}`}
            aria-current={current === item.view ? "page" : undefined}
            className={cn(
              "px-4 py-1.5 text-sm font-medium",
              current === item.view ? "bg-foreground text-background" : "hover:bg-muted",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <BlindToggle on={blind} />
    </div>
  );
}
