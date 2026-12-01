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
        { href: "/candidate/applications", label: "My applications" },
        { href: "/candidate/messages", label: "Messages", showUnread: true },
        { href: "/candidate/profile", label: "Profile" },
        { href: "/jobs", label: "Find jobs", exact: true },
      ]}
    >
      {children}
    </AppShell>
  );
}
