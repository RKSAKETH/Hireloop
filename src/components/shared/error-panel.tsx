"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shared body of every error.tsx. Shows no stack trace or internal message. */
export function ErrorPanel({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center"
    >
      <TriangleAlert className="text-destructive size-10" aria-hidden />
      <h2 className="text-lg font-semibold">Something went wrong</h2>
      <p className="text-muted-foreground text-sm">
        We could not load this page. Your data is safe. Please try again.
      </p>
      {digest && <p className="text-muted-foreground text-xs">Reference: {digest}</p>}
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
