import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="font-serif text-2xl font-medium tracking-tight">
      Hire<span className="italic">Loop</span>
    </Link>
  );
}
