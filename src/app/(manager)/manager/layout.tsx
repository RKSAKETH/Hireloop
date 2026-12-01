import { AppShell } from "@/components/layout/app-shell";
import { requireRole, requireUser } from "@/lib/auth";
import { unreadTotal } from "@/lib/conversations";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ profile }, unread] = await Promise.all([requireRole("MANAGER"), unreadTotal(user.id)]);

  return (
    <AppShell
      home="/manager"
      user={{ name: profile.fullName, avatarUrl: profile.avatarUrl }}
      unread={unread}
      items={[
        { href: "/manager", label: "Dashboard", exact: true },
        { href: "/manager/jobs", label: "Jobs" },
        { href: "/manager/messages", label: "Messages", showUnread: true },
        { href: "/manager/search", label: "Talent search" },
        { href: "/manager/settings", label: "Settings" },
      ]}
    >
      {children}
    </AppShell>
  );
}
