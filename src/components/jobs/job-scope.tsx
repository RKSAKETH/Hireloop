"use client";

import { Loader2 } from "lucide-react";
import { setJobScope } from "@/actions/scope";
import { useServerAction } from "@/components/shared/use-server-action";
import { Button } from "@/components/ui/button";
import { JOB_STATUS_LABELS } from "@/lib/format";
import type { ScopeJob } from "@/lib/scope";
import { cn } from "@/lib/utils";

/** Chooses which posted job the page is about. It stays chosen across Overview, Messages and Insights. */
export function JobScope({ jobs, selectedId }: { jobs: ScopeJob[]; selectedId: string | null }) {
  const { pending, run } = useServerAction();
  // With a single job there is nothing to choose between.
  if (jobs.length < 2) return null;

  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-center gap-2 border-y py-2.5",
        selectedId ? "border-foreground bg-mark/30" : "border-border",
      )}
    >
      <label htmlFor="job-scope" className="text-muted-foreground text-sm font-medium">
        Viewing
      </label>
      <select
        id="job-scope"
        value={selectedId ?? ""}
        disabled={pending}
        onChange={(event) => run(() => setJobScope(event.target.value || null))}
        className="border-input bg-background focus-visible:ring-ring/50 h-9 max-w-full min-w-0 rounded-lg border px-2.5 text-sm outline-hidden focus-visible:ring-3 disabled:opacity-60"
      >
        <option value="">All posted jobs ({jobs.length})</option>
        {jobs.map((job) => (
          <option key={job.id} value={job.id}>
            {job.title}
            {job.status === "OPEN" ? "" : ` (${JOB_STATUS_LABELS[job.status].toLowerCase()})`}
          </option>
        ))}
      </select>
      {pending && <Loader2 className="text-muted-foreground size-4 animate-spin" aria-hidden />}
      {selectedId && !pending && (
        <Button variant="ghost" size="sm" onClick={() => run(() => setJobScope(null))}>
          Show all jobs
        </Button>
      )}
    </div>
  );
}

/** A small button that focuses the pages on one job. */
export function FocusJobButton({ jobId, title }: { jobId: string; title: string }) {
  const { pending, run } = useServerAction();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-label={`View only ${title}`}
      onClick={() => run(() => setJobScope(jobId))}
    >
      {pending ? <Loader2 className="animate-spin" /> : null} View only
    </Button>
  );
}
