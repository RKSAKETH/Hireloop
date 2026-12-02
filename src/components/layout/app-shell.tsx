import { AppHeader, WhoSync } from "@/components/layout/app-header";
import { UnreadProvider } from "@/components/layout/unread-provider";
import type { Who } from "@/lib/who";

export function AppShell({
  who,
  unread,
  children,
}: {
  who: Who;
  unread: number;
  children: React.ReactNode;
}) {
  return (
    <UnreadProvider initial={unread}>
      <WhoSync who={who} />
      <AppHeader who={who} />
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 has-data-wide:max-w-[100rem] sm:pt-8 md:pb-8"
      >
        {children}
      </main>
    </UnreadProvider>
  );
}
