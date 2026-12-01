import Link from "next/link";
import { ScoreSample } from "@/components/landing/score-sample";
import { Button } from "@/components/ui/button";

const SCORE_PARTS = [
  {
    weight: 50,
    title: "Similarity",
    text: "How closely the resume's meaning matches the job. Names and contact details are removed before this comparison.",
  },
  {
    weight: 35,
    title: "Skills",
    text: "The share of required skills found, with a small bonus for nice-to-have skills.",
  },
  {
    weight: 15,
    title: "Experience",
    text: "Years of experience measured against the minimum you set.",
  },
];

const JOURNEY = [
  { title: "Sent", text: "Upload one PDF, with an optional note." },
  { title: "Shortlisted", text: "You get an email when your status changes." },
  { title: "Interview", text: "Pick a time from the invitation in your messages." },
  { title: "Decision", text: "Made by a person." },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24">
      <section className="flex flex-col gap-8 py-14 sm:py-20 lg:flex-row lg:items-end">
        <h1 className="flex-1 text-5xl leading-none font-normal tracking-tight sm:text-7xl lg:text-8xl">
          Every score shows its <em className="bg-mark text-mark-foreground px-2">working.</em>
        </h1>
        <div className="space-y-5 lg:max-w-xs">
          <p className="text-muted-foreground text-lg leading-relaxed">
            HireLoop reads each resume, ranks it against your job and breaks the ranking down. You
            make the decision.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="bg-foreground text-background hover:bg-foreground/85 h-12 px-6"
            >
              <Link href="/login?next=/manager/jobs/new">Post a job</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-foreground h-12 px-6">
              <Link href="/jobs">Find jobs</Link>
            </Button>
          </div>
        </div>
      </section>

      <ScoreSample />

      <section aria-labelledby="scoring" className="grid gap-10 pt-24 lg:grid-cols-[1fr_2fr]">
        <h2 id="scoring" className="text-4xl font-normal sm:text-5xl">
          Three numbers.
          <br />
          No black box.
        </h2>
        <ol className="border-foreground border-y">
          {SCORE_PARTS.map((part) => (
            <li key={part.title} className="flex gap-6 border-b py-6 last:border-b-0">
              <span className="w-16 shrink-0 font-serif text-5xl">{part.weight}</span>
              <div className="space-y-1">
                <h3 className="text-lg font-semibold">{part.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{part.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="applying" className="pt-24">
        <h2 id="applying" className="text-4xl font-normal sm:text-5xl">
          Applying? Know where you stand.
        </h2>
        <p className="text-muted-foreground mt-3 max-w-xl text-lg">
          Follow your application, read messages and book your interview in one place.
        </p>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {JOURNEY.map((step) => (
            <li key={step.title} className="border-foreground border-t-4 pt-4">
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="text-muted-foreground mt-1">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="start"
        className="bg-foreground text-background mt-24 flex flex-col gap-6 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-12"
      >
        <h2 id="start" className="text-3xl font-normal sm:text-4xl">
          Read less. <em>Understand more.</em>
        </h2>
        <Button
          asChild
          size="lg"
          className="bg-mark text-mark-foreground hover:bg-mark/85 h-12 px-6"
        >
          <Link href="/login?next=/manager/jobs/new">Post your first job</Link>
        </Button>
      </section>
    </div>
  );
}
