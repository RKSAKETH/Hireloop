import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import type { Metadata } from "next";
import Link from "next/link";
import { ConversationList } from "@/components/chat/conversation-list";
import { JobScope } from "@/components/jobs/job-scope";
import { PageHeader } from "@/components/shared/page-header";
import { requireRole } from "@/lib/auth";
import { isBlindReview } from "@/lib/blind-server";
import { listConversations } from "@/lib/conversations";
import { getJobScope } from "@/lib/scope-server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };

export default async function ManagerMessagesPage({
  searchParams,
}: PageProps<"/manager/messages">) {
  const { user } = await requireRole("MANAGER");
  const params = await searchParams;
  const unreadOnly = params.show === "unread";
  const [blind, { jobs, selected }] = await Promise.all([isBlindReview(), getJobScope(user.id)]);
  const all = await listConversations(user.id, "MANAGER", blind, selected?.id ?? null);
  const unreadCount = all.filter((conversation) => conversation.unread > 0).length;
  const conversations = unreadOnly ? all.filter((conversation) => conversation.unread > 0) : all;

  const tab = (active: boolean) =>
    cn(
      "rounded-lg px-3 py-1.5 text-sm font-medium",
      active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted",
    );

  return (
    <div className="mx-auto max-w-3xl">
      <RealtimeRefresh table="messages" />
      <FreshOnReturn />
      <PageHeader title="Messages" />
      <JobScope jobs={jobs} selectedId={selected?.id ?? null} />
      <nav aria-label="Filter messages" className="mb-4 flex gap-1">
        <Link
          href="/manager/messages"
          aria-current={unreadOnly ? undefined : "page"}
          className={tab(!unreadOnly)}
        >
          All ({all.length})
        </Link>
        <Link
          href="/manager/messages?show=unread"
          aria-current={unreadOnly ? "page" : undefined}
          className={tab(unreadOnly)}
        >
          Unread ({unreadCount})
        </Link>
      </nav>
      <ConversationList
        conversations={conversations}
        basePath="/manager/applications"
        emptyDescription={
          unreadOnly
            ? "You are up to date."
            : selected
              ? "Conversations appear here as soon as candidates apply to this job."
              : "Conversations appear here as soon as candidates apply."
        }
      />
    </div>
  );
}
