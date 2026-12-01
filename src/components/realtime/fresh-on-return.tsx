import { randomUUID } from "node:crypto";
import { RefreshOnReturn } from "@/components/realtime/refresh-on-return";

/**
 * For pages with data that other people change. A visited page is shown instantly from
 * the browser's cache. If something changed since it was first shown, the latest version
 * is then fetched in the background.
 */
export function FreshOnReturn() {
  // Identifies this one server render, so the browser can tell when it is being reused.
  return <RefreshOnReturn renderId={randomUUID()} />;
}
