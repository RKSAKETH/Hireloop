import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import type { Metadata } from "next";
import { ConversationList } from "@/components/chat/conversation-list";
import { PageHeader } from "@/components/shared/page-header";
import { requireRole } from "@/lib/auth";
import { listConversations } from "@/lib/conversations";

export const metadata: Metadata = { title: "Messages" };

export default async function CandidateMessagesPage() {
  const { user } = await requireRole("CANDIDATE");
  const conversations = await listConversations(user.id, "CANDIDATE");

  return (
    <div className="mx-auto max-w-3xl">
      <RealtimeRefresh table="messages" />
      <FreshOnReturn />
      <PageHeader title="Messages" />
      <ConversationList
        conversations={conversations}
        basePath="/candidate/applications"
        emptyDescription="A conversation is created for every job you apply to."
      />
    </div>
  );
}
