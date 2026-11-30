"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId } from "react";
import { createClient } from "@/lib/supabase/client";

const DEBOUNCE_MS = 600;

/**
 * Re-renders the current page on the server when rows the user may read change.
 * The event payload is ignored on purpose: data always comes back through the
 * authorized server queries. Row Level Security limits which events arrive.
 */
export function RealtimeRefresh({ table }: { table: "applications" | "messages" }) {
  const router = useRouter();
  const id = useId();

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    const channel = supabase
      .channel(`refresh:${table}:${id}`)
      .on(
        "postgres_changes",
        { event: table === "messages" ? "INSERT" : "*", schema: "public", table },
        () => {
          clearTimeout(timer);
          timer = setTimeout(() => router.refresh(), DEBOUNCE_MS);
        },
      );

    // Send the signed-in user's token before subscribing, otherwise RLS sees "anon".
    void supabase.realtime.setAuth().then(() => {
      if (!cancelled) channel.subscribe();
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [table, id, router]);

  return null;
}
