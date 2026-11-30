"use client";

import { CalendarDays, ExternalLink } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { parseCalLink, prefilledCalUrl } from "@/lib/cal";

// The embed script only runs in the browser and is loaded when the dialog opens.
const CalEmbed = dynamic(() => import("@/components/chat/cal-embed"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

export function InviteCard({
  calLink,
  note,
  canBook,
  attendee,
}: {
  calLink: string | undefined;
  note: string | null | undefined;
  canBook: boolean;
  attendee: { name: string; email: string };
}) {
  // Checked again before rendering: never turn an unexpected value into a link.
  const link = parseCalLink(calLink);

  return (
    <div className="bg-card text-card-foreground w-72 max-w-full space-y-3 rounded-xl border p-4">
      <p className="flex items-center gap-2 font-semibold">
        <CalendarDays className="text-primary size-5" aria-hidden />
        Interview invitation
      </p>
      {note && <p className="text-sm break-words whitespace-pre-wrap">{note}</p>}

      {!link ? (
        <p className="text-muted-foreground text-sm">The booking link is not available.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {canBook && (
            <Dialog>
              <DialogTrigger asChild>
                <Button>Book a time</Button>
              </DialogTrigger>
              <DialogContent className="flex h-[85dvh] max-w-3xl flex-col sm:max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Book your interview</DialogTitle>
                  <DialogDescription>
                    If the calendar does not load, open it in a new tab.
                  </DialogDescription>
                </DialogHeader>
                <div className="min-h-0 flex-1">
                  <CalEmbed path={link.path} {...attendee} />
                </div>
                <Button asChild variant="outline">
                  <a
                    href={prefilledCalUrl(link, attendee)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink /> Open in new tab
                  </a>
                </Button>
              </DialogContent>
            </Dialog>
          )}
          <Button asChild variant="outline">
            <a
              href={canBook ? prefilledCalUrl(link, attendee) : link.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink /> {canBook ? "Open in new tab" : "Open booking page"}
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
