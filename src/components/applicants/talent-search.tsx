"use client";

import { Search, SearchX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { searchTalent } from "@/actions/search";
import { EmptyState } from "@/components/shared/empty-state";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { ApplicationStatusBadge } from "@/components/shared/status-badges";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPercent } from "@/lib/format";
import type { TalentMatch } from "@/lib/vectors";

export function TalentSearch() {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<TalentMatch[] | null>(null);
  const { pending, run } = useServerAction();

  return (
    <div className="space-y-6">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => searchTalent(query), setMatches);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          minLength={3}
          maxLength={500}
          required
          placeholder="Led a backend team and used PostgreSQL in production"
          aria-label="Describe who you are looking for"
          className="h-10"
        />
        <SubmitButton pending={pending} className="h-10">
          {!pending && <Search />} Search
        </SubmitButton>
      </form>

      {pending ? (
        <div role="status" aria-label="Searching" className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : matches === null ? null : matches.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No applicants to search yet"
          description="Results come from processed applications to your own jobs."
        />
      ) : (
        <ol aria-live="polite" className="space-y-3">
          {matches.map((match) => (
            <li key={match.applicationId}>
              <Card className="hover:border-primary/50 relative transition-colors">
                <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <Link
                      href={`/manager/applications/${match.applicationId}`}
                      className="font-semibold after:absolute after:inset-0"
                    >
                      {match.candidateName}
                    </Link>
                    <p className="text-muted-foreground truncate text-sm">
                      {[match.headline, `Applied to ${match.jobTitle}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm tabular-nums">
                      Similarity {formatPercent(Math.max(0, match.similarity))}
                    </span>
                    <ApplicationStatusBadge status={match.status} />
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
