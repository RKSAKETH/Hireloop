import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t max-md:[body:has([data-public-nav])_&]:pb-20">
      <div className="text-muted-foreground mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm sm:flex-row">
        <p>HireLoop: AI-assisted hiring</p>
        <nav aria-label="Legal" className="flex gap-4">
          <Link href="/privacy" className="hover:text-foreground hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-foreground hover:underline">
            Terms and Conditions
          </Link>
        </nav>
      </div>
    </footer>
  );
}
