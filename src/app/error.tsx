"use client";

import { ErrorPanel } from "@/components/shared/error-panel";

// Catches errors thrown by route-group layouts, which their own error.tsx cannot.
export default function RootError(props: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="flex-1 px-4">
      <ErrorPanel {...props} />
    </main>
  );
}
