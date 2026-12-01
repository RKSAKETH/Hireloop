import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { FreshOnReturn } from "@/components/realtime/fresh-on-return";
import type { Metadata } from "next";
import { ConversationList } from "@/components/chat/conversation-list";
import { PageHeader } from "@/components/shared/page-header";
import { requireRole } from "@/lib/auth";
import { isBlindReview } from "@/lib/blind-server";
import { listConversations } from "@/lib/conversations";

export const metadata: Metadata = { title: "Messages" };

export default async function ManagerMessagesPage() {
  const { user } = await requireRole("MANAGER");
  const conversations = await listConversations(user.id, "MANAGER", await isBlindReview());

  return (
    <div className="mx-auto max-w-3xl">
      <RealtimeRefresh table="messages" />
      <FreshOnReturn />
      <PageHeader title="Messages" />
      <ConversationList
        conversations={conversations}
        basePath="/manager/applications"
        emptyDescription="Conversations appear here as soon as candidates apply."
      />
    </div>
  );
}
