import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-24">
      <p className="text-primary text-5xl font-bold">404</p>
      <h1 className="text-lg font-semibold">We could not find that page</h1>
      <p className="text-muted-foreground max-w-sm text-center text-sm">
        It may have been removed, or you may not have access to it.
      </p>
      <Button asChild>
        <Link href="/">Back to home</Link>
      </Button>
    </main>
  );
}
