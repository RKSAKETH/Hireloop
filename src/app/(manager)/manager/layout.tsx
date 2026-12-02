import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { requireRole, requireUser } from "@/lib/auth";
import { unreadTotal } from "@/lib/conversations";

export const metadata: Metadata = {
  title: { template: "%s · Recruiter · HireLoop", default: "Recruiter" },
};

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ profile }, unread] = await Promise.all([requireRole("MANAGER"), unreadTotal(user.id)]);

  return (
    <AppShell
      who={{
        role: "MANAGER",
        name: profile.fullName,
        avatarUrl: profile.avatarUrl,
        company: profile.companyName ?? null,
      }}
      unread={unread}
    >
      {children}
    </AppShell>
  );
}
