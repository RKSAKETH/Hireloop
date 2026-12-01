import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getViewer } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { destinationFor } from "@/lib/roles";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const viewer = await getViewer();
  if (viewer) {
    redirect(viewer.profile ? destinationFor(viewer.profile.role, next) : "/onboarding");
  }

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-16">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            <h1>Sign in to HireLoop</h1>
          </CardTitle>
          <CardDescription>New here? Signing in creates your account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {params.error && (
            <Alert variant="destructive">
              <AlertDescription>Sign-in did not complete. Please try again.</AlertDescription>
            </Alert>
          )}
          <LoginForm next={next} emailAuth={publicEnv().NEXT_PUBLIC_ENABLE_EMAIL_AUTH === "true"} />
          <p className="text-muted-foreground text-center text-xs">
            By signing in, you agree to the{" "}
            <Link href="/terms" className="underline underline-offset-4">
              Terms and Conditions
            </Link>{" "}
            and acknowledge the{" "}
            <Link href="/privacy" className="underline underline-offset-4">
              Privacy Policy
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
