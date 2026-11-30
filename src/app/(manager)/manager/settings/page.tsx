import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile/profile-form";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function ManagerSettingsPage() {
  const { profile } = await requireRole("MANAGER");
  const { fullName, companyName, jobTitle, calLink, email } = profile;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Settings"
        description="Candidates see your company name. Your booking link is used for interview invites."
      />
      <Card>
        <CardContent>
          <ProfileForm
            role="MANAGER"
            email={email}
            defaults={{ fullName, companyName, jobTitle, calLink }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
