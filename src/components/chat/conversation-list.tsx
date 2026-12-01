import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import type { ConversationSummary } from "@/lib/conversations";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ConversationList({
  conversations,
  basePath,
  emptyDescription,
}: {
  conversations: ConversationSummary[];
  basePath: "/manager/applications" | "/candidate/applications";
  emptyDescription: string;
}) {
  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={MessagesSquare}
        title="No conversations yet"
        description={emptyDescription}
      />
    );
  }

  return (
    <ul className="border-foreground bg-card divide-y border-y">
      {conversations.map((conversation) => (
        <li key={conversation.id}>
          <Link
            href={`${basePath}/${conversation.applicationId}#chat`}
            className={cn(
              "hover:bg-muted/60 focus-visible:bg-muted flex items-center gap-3 border-l-4 border-l-transparent px-4 py-4",
              conversation.unread > 0 && "border-l-primary",
            )}
          >
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "truncate font-serif text-lg",
                  conversation.unread > 0 && "font-semibold",
                )}
              >
                {conversation.title}
                <span className="text-muted-foreground font-sans text-sm font-normal">
                  {" "}
                  · {conversation.subtitle}
                </span>
              </p>
              <p className="text-muted-foreground truncate text-sm">{conversation.preview}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {conversation.lastMessageAt && (
                <span className="text-muted-foreground text-xs">
                  {formatDate(conversation.lastMessageAt)}
                </span>
              )}
              {conversation.unread > 0 && (
                <Badge>
                  {conversation.unread}
                  <span className="sr-only"> unread</span>
                </Badge>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
