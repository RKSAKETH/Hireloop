import { AppShell } from "@/components/layout/app-shell";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { requireRole } from "@/lib/auth";
import { unreadTotal } from "@/lib/conversations";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireRole("MANAGER");
  const unread = await unreadTotal(user.id);

  return (
    <AppShell
      home="/manager"
      user={{ name: profile.fullName, avatarUrl: profile.avatarUrl }}
      items={[
        { href: "/manager", label: "Dashboard", exact: true },
        { href: "/manager/jobs", label: "Jobs" },
        { href: "/manager/messages", label: "Messages", badge: unread },
        { href: "/manager/search", label: "Talent search" },
        { href: "/manager/settings", label: "Settings" },
      ]}
    >
      <RealtimeRefresh table="messages" />
      {children}
    </AppShell>
  );
}
