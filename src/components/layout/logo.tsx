import { RefreshCcwDot } from "lucide-react";
import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <span className="bg-primary text-primary-foreground grid size-8 place-items-center rounded-lg">
        <RefreshCcwDot className="size-5" aria-hidden />
      </span>
      HireLoop
    </Link>
  );
}
