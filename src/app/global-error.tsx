"use client";

import "./globals.css";
import { ErrorPanel } from "@/components/shared/error-panel";

export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong · HireLoop</title>
        <ErrorPanel {...props} />
      </body>
    </html>
  );
}
