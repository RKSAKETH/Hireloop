import Link from "next/link";
import { serverEnv } from "@/lib/env";

export type LegalSection = {
  id: string;
  title: string;
  content: React.ReactNode;
};

/** The address users already receive email from, so it is not repeated in the code. */
export function ContactLink() {
  const email = serverEnv().GMAIL_USER;
  return <a href={`mailto:${email}`}>{email}</a>;
}

export function LegalPage({
  title,
  updated,
  intro,
  sections,
  related,
}: {
  title: string;
  updated: string;
  intro: React.ReactNode;
  sections: LegalSection[];
  related: { href: "/privacy" | "/terms"; label: string };
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <header className="space-y-3 border-b pb-8">
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{title}</h1>
        <p className="text-muted-foreground text-sm">Last updated: {updated}</p>
        <div className="text-muted-foreground">{intro}</div>
      </header>

      <nav aria-labelledby="contents" className="bg-muted/50 my-8 rounded-xl border p-5">
        <h2 id="contents" className="mb-3 text-sm font-semibold">
          On this page
        </h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm sm:columns-2 sm:gap-12">
          {sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} className="hover:text-primary hover:underline">
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="space-y-10">
        {sections.map((section, index) => (
          // The scroll margin keeps headings clear of the sticky site header.
          <section key={section.id} aria-labelledby={section.id} className="space-y-3">
            <h2 id={section.id} className="scroll-mt-24 text-xl font-semibold">
              {index + 1}. {section.title}
            </h2>
            <div className="text-muted-foreground [&_a]:text-primary [&_strong]:text-foreground space-y-3 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
              {section.content}
            </div>
          </section>
        ))}
      </div>

      <p className="text-muted-foreground mt-12 border-t pt-6 text-sm">
        See also our{" "}
        <Link href={related.href} className="text-primary underline underline-offset-4">
          {related.label}
        </Link>
        .
      </p>
    </article>
  );
}
