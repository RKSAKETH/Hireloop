"use client";

import { RotateCw, SendHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { fetchMessages, markConversationRead, sendMessage } from "@/actions/chat";
import { InviteCard } from "@/components/chat/invite-card";
import { InviteDialog } from "@/components/chat/invite-dialog";
import { useLiveApplication } from "@/components/jobs/live-application";
import { useUnread } from "@/components/layout/unread-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fromRealtimeRow, mergeMessages, MESSAGE_MAX, type ChatMessage } from "@/lib/messages";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type ChatPanelProps = {
  conversationId: string;
  currentUserId: string;
  side: "MANAGER" | "CANDIDATE";
  initialMessages: ChatMessage[];
  /** The application was withdrawn: history stays, sending stops. */
  closed: boolean;
  /** The candidate, used to prefill the booking form. */
  attendee: { name: string; email: string };
  managerCalLink?: string | null;
};

const timeFormat = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function ChatPanel({
  conversationId,
  currentUserId,
  side,
  initialMessages,
  closed,
  attendee,
  managerCalLink,
}: ChatPanelProps) {
  // Messages learned in the browser. Server-rendered history arrives through props.
  const [local, setLocal] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const messages = mergeMessages(initialMessages, local);
  const { refresh: refreshUnread } = useUnread();
  // Present on the candidate's page, which shows status changes announced in the chat.
  const publish = useLiveApplication()?.publish;

  const add = useCallback(
    (...incoming: ChatMessage[]) => {
      setLocal((current) => mergeMessages(current, incoming));
      publish?.(incoming);
    },
    [publish],
  );

  // Subscribe on mount, unsubscribe on unmount.
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    // A unique topic: React may mount twice in development.
    const channel = supabase.channel(`chat:${conversationId}:${crypto.randomUUID()}`).on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        const message = fromRealtimeRow(payload.new);
        if (message) add(message);
      },
    );

    // Send the user's token first, otherwise Row Level Security sees "anon".
    void supabase.realtime.setAuth().then(() => {
      if (cancelled) return;
      channel.subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        // Fill any gap between the server render (or a dropped connection) and now.
        void fetchMessages(conversationId).then((result) => {
          if (result.ok && !cancelled) add(...result.data);
        });
      });
    });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [conversationId, add]);

  // Auto-scroll to the newest message.
  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lastId]);

  // Mark as read when the conversation is visible and something new has arrived.
  const lastIncomingId = messages.findLast((message) => message.senderId !== currentUserId)?.id;
  useEffect(() => {
    if (!lastIncomingId) return;
    const markRead = () => {
      if (document.visibilityState !== "visible") return;
      void markConversationRead(conversationId).then((result) => {
        if (result.ok && result.data.changed) refreshUnread();
      });
    };
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [conversationId, lastIncomingId, refreshUnread]);

  // Candidates can write once the manager has sent something.
  const opened =
    side === "MANAGER" ||
    messages.some((message) => message.senderId && message.senderId !== currentUserId);
  const canSend = !closed && opened;

  async function deliver(message: ChatMessage) {
    setLocal((current) => [
      ...current.filter((item) => item.id !== message.id),
      { ...message, delivery: "sending" },
    ]);

    let error = "We could not reach the server.";
    try {
      const result = await sendMessage({ conversationId, id: message.id, body: message.body });
      if (result.ok) {
        add(result.data);
        return;
      }
      error = result.error;
    } catch {
      // Network failure: fall through to the failed state.
    }
    toast.error(error);
    setLocal((current) =>
      // Only a still-pending copy: Realtime may already have confirmed the message.
      current.map((item) =>
        item.id === message.id && item.delivery ? { ...item, delivery: "failed" } : item,
      ),
    );
  }

  function submit() {
    const body = draft.trim();
    if (!body || !canSend) return;
    setDraft("");
    void deliver({
      id: crypto.randomUUID(),
      senderId: currentUserId,
      type: "TEXT",
      body,
      meta: null,
      createdAt: new Date().toISOString(),
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={listRef}
        role="log"
        aria-label="Conversation"
        aria-live="polite"
        tabIndex={0}
        className="bg-muted/40 focus-visible:ring-ring/50 flex h-96 flex-col gap-3 overflow-y-auto rounded-xl border p-3 outline-none focus-visible:ring-3"
      >
        {messages.length === 0 && (
          <p className="text-muted-foreground m-auto text-center text-sm">
            {side === "MANAGER"
              ? "No messages yet. Say hello to start the conversation."
              : "No messages yet. The hiring manager will start the conversation."}
          </p>
        )}
        {messages.map((message) => {
          const mine = message.senderId === currentUserId;
          if (message.type === "SYSTEM") {
            return (
              <p key={message.id} className="text-muted-foreground text-center text-xs">
                {message.body} ·{" "}
                <time dateTime={message.createdAt} suppressHydrationWarning>
                  {timeFormat.format(new Date(message.createdAt))}
                </time>
              </p>
            );
          }
          return (
            <div
              key={message.id}
              className={cn("flex max-w-[85%] flex-col gap-1", mine ? "self-end" : "self-start")}
            >
              <span className="sr-only">{mine ? "You said:" : "They said:"}</span>
              {message.type === "INTERVIEW_INVITE" ? (
                <InviteCard
                  calLink={message.meta?.calLink}
                  note={message.meta?.note}
                  canBook={side === "CANDIDATE"}
                  attendee={attendee}
                />
              ) : (
                <p
                  className={cn(
                    "rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap",
                    mine ? "bg-primary text-primary-foreground" : "bg-card border",
                    message.delivery === "sending" && "opacity-60",
                  )}
                >
                  {message.body}
                </p>
              )}
              <span className={cn("text-muted-foreground text-xs", mine && "text-right")}>
                {message.delivery === "sending" ? (
                  "Sending..."
                ) : message.delivery === "failed" ? (
                  <Button variant="link" size="xs" onClick={() => void deliver(message)}>
                    <RotateCw /> Not sent. Retry
                  </Button>
                ) : (
                  <time dateTime={message.createdAt} suppressHydrationWarning>
                    {timeFormat.format(new Date(message.createdAt))}
                  </time>
                )}
              </span>
            </div>
          );
        })}
      </div>

      {side === "MANAGER" && !closed && (
        <div>
          <InviteDialog
            conversationId={conversationId}
            calLink={managerCalLink ?? null}
            onSent={add}
          />
        </div>
      )}

      {canSend ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className="flex items-end gap-2"
        >
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends, Shift+Enter adds a line. Ignore Enter while composing text.
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit();
              }
            }}
            maxLength={MESSAGE_MAX}
            rows={2}
            placeholder="Write a message"
            aria-label="Message"
            className="min-h-0 resize-none"
          />
          <Button type="submit" size="icon-lg" disabled={!draft.trim()} aria-label="Send message">
            <SendHorizontal />
          </Button>
        </form>
      ) : (
        <p className="text-muted-foreground text-sm">
          {closed
            ? "This application was withdrawn, so the conversation is closed."
            : "You can reply once the hiring manager has sent the first message."}
        </p>
      )}
    </div>
  );
}
