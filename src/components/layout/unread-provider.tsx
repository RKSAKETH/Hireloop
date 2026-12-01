"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { markDataChanged } from "@/components/realtime/data-changes";
import { createClient } from "@/lib/supabase/client";

const DEBOUNCE_MS = 250;
const responseSchema = z.object({ unread: z.number().int().nonnegative() });

const UnreadContext = createContext<{ unread: number; refresh: () => void }>({
  unread: 0,
  refresh: () => {},
});

export const useUnread = () => useContext(UnreadContext);

/**
 * Mounted for the whole signed-in area. Keeps the unread badge live (only the number is
 * fetched, never the page) and notes changes, so cached pages know to refresh.
 */
export function UnreadProvider({
  initial,
  children,
}: {
  initial: number;
  children: React.ReactNode;
}) {
  const [unread, setUnread] = useState(initial);
  const [fromServer, setFromServer] = useState(initial);
  // A new server render of the layout wins over the last fetched number.
  if (initial !== fromServer) {
    setFromServer(initial);
    setUnread(initial);
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);
  const refresh = useCallback(() => {
    markDataChanged();
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const request = ++latest.current;
      try {
        const response = await fetch("/api/unread", { cache: "no-store" });
        const body = responseSchema.safeParse(await response.json());
        // An older answer must not overwrite a newer one.
        if (body.success && request === latest.current) setUnread(body.data.unread);
      } catch {
        // Offline: the next message or page load corrects the number.
      }
    }, DEBOUNCE_MS);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    // Row Level Security limits the events to this user's conversations and, for managers,
    // their applicants.
    const channel = supabase
      .channel(`unread:${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, refresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "applications" },
        markDataChanged,
      );
    void supabase.realtime.setAuth().then(() => {
      if (!cancelled) channel.subscribe();
    });
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
      void supabase.removeChannel(channel);
    };
  }, [refresh]);

  return <UnreadContext value={{ unread, refresh }}>{children}</UnreadContext>;
}
