import { BriefcaseBusiness, LayoutDashboard, MessagesSquare, Search, Settings } from "lucide-react";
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
        {
          href: "/manager",
          label: "Dashboard",
          shortLabel: "Home",
          icon: <LayoutDashboard />,
          exact: true,
        },
        { href: "/manager/jobs", label: "Jobs", shortLabel: "Jobs", icon: <BriefcaseBusiness /> },
        {
          href: "/manager/messages",
          label: "Messages",
          shortLabel: "Messages",
          icon: <MessagesSquare />,
          showUnread: true,
        },
        { href: "/manager/search", label: "Talent search", shortLabel: "Search", icon: <Search /> },
        {
          href: "/manager/settings",
          label: "Settings",
          shortLabel: "Settings",
          icon: <Settings />,
        },
      ]}
    >
      {children}
    </AppShell>
  );
}
