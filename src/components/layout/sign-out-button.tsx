import { LogOut } from "lucide-react";
import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" variant="ghost" size="sm" aria-label="Sign out">
        <LogOut />
        <span className="hidden sm:inline">Sign out</span>
      </Button>
    </form>
  );
}
