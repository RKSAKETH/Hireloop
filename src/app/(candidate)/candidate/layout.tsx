import { FileText, MessagesSquare, Search, UserRound } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { requireRole, requireUser } from "@/lib/auth";
import { unreadTotal } from "@/lib/conversations";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ profile }, unread] = await Promise.all([requireRole("CANDIDATE"), unreadTotal(user.id)]);

  return (
    <AppShell
      home="/candidate/applications"
      user={{ name: profile.fullName, avatarUrl: profile.avatarUrl }}
      unread={unread}
      items={[
        {
          href: "/candidate/applications",
          label: "My applications",
          shortLabel: "Applications",
          icon: <FileText />,
        },
        {
          href: "/candidate/messages",
          label: "Messages",
          shortLabel: "Messages",
          icon: <MessagesSquare />,
          showUnread: true,
        },
        {
          href: "/candidate/profile",
          label: "Profile",
          shortLabel: "Profile",
          icon: <UserRound />,
        },
        { href: "/jobs", label: "Find jobs", shortLabel: "Jobs", icon: <Search />, exact: true },
      ]}
    >
      {children}
    </AppShell>
  );
}
