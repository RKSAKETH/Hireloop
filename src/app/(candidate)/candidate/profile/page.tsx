import type { Metadata } from "next";
import { DeleteAccount } from "@/components/profile/delete-account";
import { ProfileForm } from "@/components/profile/profile-form";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Profile" };

export default async function CandidateProfilePage() {
  const { profile } = await requireRole("CANDIDATE");
  const { fullName, headline, phone, linkedinUrl, githubUrl, email } = profile;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Your profile"
        description="Hiring managers see this with your applications."
      />
      <Card>
        <CardContent>
          <ProfileForm
            role="CANDIDATE"
            email={email}
            defaults={{ fullName, headline, phone, linkedinUrl, githubUrl }}
          />
        </CardContent>
      </Card>
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>Delete account data</CardTitle>
          <CardDescription>
            Removes your applications, resume files and conversations permanently.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccount />
        </CardContent>
      </Card>
    </div>
  );
}
