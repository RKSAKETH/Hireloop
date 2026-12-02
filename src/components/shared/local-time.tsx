"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

const FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

/**
 * A date and time shown in the reader's own time zone. The server cannot know it, so the
 * first paint is in UTC and is replaced by the local time as soon as the page is live.
 */
export function LocalTime({ iso, end }: { iso: string; end?: string }) {
  const text = useSyncExternalStore(
    noSubscription,
    () => describe(iso, end, undefined),
    () => describe(iso, end, "UTC"),
  );
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {text}
    </time>
  );
}

function describe(iso: string, end: string | undefined, timeZone: string | undefined): string {
  const start = new Date(iso);
  const options: Intl.DateTimeFormatOptions = { ...FORMAT, timeZone };
  const first = new Intl.DateTimeFormat("en-GB", options).format(start);
  const to = end
    ? new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", timeZone }).format(
        new Date(end),
      )
    : null;
  const zone = timeZone === "UTC" ? " UTC" : "";
  return `${first}${to ? ` to ${to}` : ""}${zone}`;
}
