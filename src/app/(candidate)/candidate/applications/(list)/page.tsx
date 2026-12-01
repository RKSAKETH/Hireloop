import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import { FileSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ApplicationStatusBadge } from "@/components/shared/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { unreadCounts } from "@/lib/conversations";
import { candidateApplicationSelect, toCandidateApplicationDTO } from "@/lib/dto";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "My applications" };

export default async function CandidateApplicationsPage() {
  const { user } = await requireRole("CANDIDATE");
  const [rows, unread] = await Promise.all([
    prisma.application.findMany({
      where: { candidateId: user.id },
      orderBy: { createdAt: "desc" },
      select: candidateApplicationSelect,
    }),
    unreadCounts(user.id),
  ]);
  const applications = rows.map(toCandidateApplicationDTO);

  const browse = (
    <Button asChild>
      <Link href="/jobs">Browse jobs</Link>
    </Button>
  );

  return (
    <div className="mx-auto max-w-3xl">
      <RealtimeRefresh table="messages" />
      <FreshOnReturn />
      <PageHeader title="My applications" actions={applications.length > 0 ? browse : undefined} />
      {applications.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="No applications yet"
          description="Find a role you like and apply with your resume."
          action={browse}
        />
      ) : (
        <ul className="space-y-3">
          {applications.map((application) => {
            const count = application.conversationId
              ? (unread.get(application.conversationId) ?? 0)
              : 0;
            return (
              <li key={application.id}>
                <Card className="hover:border-primary/50 relative transition-colors">
                  <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Link
                        href={`/candidate/applications/${application.id}`}
                        className="font-semibold break-words after:absolute after:inset-0"
                      >
                        {application.job.title}
                      </Link>
                      <p className="text-muted-foreground text-sm">
                        {application.job.companyName} · Applied {formatDate(application.appliedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {count > 0 && <Badge>{count} new</Badge>}
                      <ApplicationStatusBadge status={application.status} />
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
