import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { requireRole, requireUser } from "@/lib/auth";
import { unreadTotal } from "@/lib/conversations";

export const metadata: Metadata = {
  title: { template: "%s · Candidate · HireLoop", default: "Candidate" },
};

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ profile }, unread] = await Promise.all([requireRole("CANDIDATE"), unreadTotal(user.id)]);

  return (
    <AppShell
      who={{
        role: "CANDIDATE",
        name: profile.fullName,
        avatarUrl: profile.avatarUrl,
        company: null,
      }}
      unread={unread}
    >
      {children}
    </AppShell>
  );
}
