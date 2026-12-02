import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { withNext } from "@/lib/auth-links";
import { cn } from "@/lib/utils";

/** The card around the sign-in, sign-up and password pages. */
export function AuthShell({
  title,
  description,
  tab,
  next = null,
  children,
}: {
  title: string;
  description: React.ReactNode;
  /** Shows the Sign in and Create account tabs, with this one marked as current. */
  tab?: "signin" | "signup";
  next?: string | null;
  children: React.ReactNode;
}) {
  const tabs = [
    { id: "signin", href: withNext("/login", next), label: "Sign in" },
    { id: "signup", href: withNext("/signup", next), label: "Create account" },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-16">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            <h1>{title}</h1>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {tab && (
            <nav aria-label="Sign in or create an account" className="grid grid-cols-2 border">
              {tabs.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={item.id === tab ? "page" : undefined}
                  className={cn(
                    "py-2 text-center text-sm font-medium",
                    item.id === tab
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
          {children}
          <p className="text-muted-foreground text-center text-xs">
            By continuing, you agree to the{" "}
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

/** "or use email" between the Google button and the email form. */
export function OrDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <span className="bg-border h-px flex-1" />
      <span className="text-muted-foreground text-xs">or use email</span>
      <span className="bg-border h-px flex-1" />
    </div>
  );
}
