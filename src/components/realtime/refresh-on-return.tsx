"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { dataChangedSince } from "@/components/realtime/data-changes";

/** When each server render was first shown in this tab. */
const firstShown = new Map<string, number>();

export function RefreshOnReturn({ renderId }: { renderId: string }) {
  const router = useRouter();

  useEffect(() => {
    const shownAt = firstShown.get(renderId);
    if (shownAt === undefined) firstShown.set(renderId, Date.now());
    // Seen before, so it came from the cache. Refreshing also empties the cache for other
    // pages, which is why it only happens after a change.
    else if (dataChangedSince(shownAt)) router.refresh();
  }, [renderId, router]);

  return null;
}
