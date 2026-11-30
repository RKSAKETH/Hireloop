import { AppShell } from "@/components/layout/app-shell";
import { RealtimeRefresh } from "@/components/realtime/realtime-refresh";
import { requireRole } from "@/lib/auth";
import { unreadTotal } from "@/lib/conversations";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireRole("CANDIDATE");
  const unread = await unreadTotal(user.id);

  return (
    <AppShell
      home="/candidate/applications"
      user={{ name: profile.fullName, avatarUrl: profile.avatarUrl }}
      items={[
        { href: "/candidate/applications", label: "My applications" },
        { href: "/candidate/messages", label: "Messages", badge: unread },
        { href: "/candidate/profile", label: "Profile" },
        { href: "/jobs", label: "Find jobs", exact: true },
      ]}
    >
      <RealtimeRefresh table="messages" />
      {children}
    </AppShell>
  );
}
