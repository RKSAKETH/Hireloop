"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

// next-themes renders an inline script that sets the theme before the first paint. It
// only needs to run from the server HTML; React 19 warns about runnable script tags
// rendered in the browser, so there it is marked as plain data.
const scriptProps = typeof window === "undefined" ? undefined : { type: "application/json" };

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      scriptProps={scriptProps}
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
