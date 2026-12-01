"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent } from "react";
import { useApplicationStatus } from "@/components/applicants/application-status-provider";
import { Button } from "@/components/ui/button";
import { canChangeStatus } from "@/lib/status";

// Keys must never fire while someone is typing or answering a dialog.
const TYPING =
  "input, textarea, select, [contenteditable='true'], [role='dialog'], [role='alertdialog']";

/** Previous and next applicant, with J, K and S as keyboard shortcuts. */
export function ReviewKeys({
  previousId,
  nextId,
}: {
  previousId: string | null;
  nextId: string | null;
}) {
  const router = useRouter();
  const { status, pending, change } = useApplicationStatus();
  // Shortlisting emails the candidate, so the key only works on a new application.
  const canShortlist = status === "SUBMITTED" && canChangeStatus("MANAGER", status, "SHORTLISTED");

  // The chat sits far down the page and arrives after the loading screen, so a link
  // ending in #chat is scrolled to once the page is really there.
  useEffect(() => {
    if (window.location.hash === "#chat") document.getElementById("chat")?.scrollIntoView();
  }, []);

  // Loaded ahead of time, so moving between applicants feels immediate.
  useEffect(() => {
    for (const id of [previousId, nextId]) {
      if (id) router.prefetch(`/manager/applications/${id}`);
    }
  }, [router, previousId, nextId]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest(TYPING)) return;
    const key = event.key.toLowerCase();
    if (key === "j" && nextId) router.push(`/manager/applications/${nextId}`);
    if (key === "k" && previousId) router.push(`/manager/applications/${previousId}`);
    if (key === "s" && canShortlist && !pending) change("SHORTLISTED");
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const steps = [
    { id: previousId, label: "Previous", icon: ChevronLeft },
    { id: nextId, label: "Next", icon: ChevronRight },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-muted-foreground mr-1 hidden font-mono text-xs lg:block">
        J next · K previous{canShortlist && " · S shortlist (emails them)"}
      </p>
      {steps.map(({ id, label, icon: Icon }) =>
        id ? (
          <Button key={label} asChild variant="outline" size="sm">
            <Link href={`/manager/applications/${id}`}>
              <Icon aria-hidden /> {label}
            </Link>
          </Button>
        ) : (
          <Button key={label} variant="outline" size="sm" disabled>
            <Icon aria-hidden /> {label}
          </Button>
        ),
      )}
    </div>
  );
}
