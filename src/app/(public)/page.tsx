import { ArrowRight, FileText, ListChecks, MessagesSquare, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { resumeProcessors } from "@/lib/ai/provider-notice";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STEPS = [
  {
    icon: FileText,
    title: "Post a job, collect resumes",
    text: "Describe the role and the skills it needs. Candidates apply with a PDF resume.",
  },
  {
    icon: ListChecks,
    title: "Review an explainable ranking",
    text: "Each applicant gets a score you can break down into similarity, skills and experience, with strengths, gaps and interview questions.",
  },
  {
    icon: MessagesSquare,
    title: "Talk and schedule",
    text: "Message candidates in the app and send a Cal.com booking link when you are ready to meet.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      <section className="flex flex-col items-center gap-6 py-16 text-center sm:py-24">
        <p className="bg-accent text-accent-foreground rounded-full px-3 py-1 text-sm font-medium">
          AI-assisted hiring for small teams
        </p>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-6xl">
          Find the right people, and know <span className="text-primary">why</span>
        </h1>
        <p className="text-muted-foreground max-w-2xl text-lg text-balance">
          HireLoop reads every resume, ranks applicants against your job and shows its working. The
          AI assists. You decide.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="h-11 px-6">
            <Link href="/jobs">
              Find jobs <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-11 px-6">
            <Link href="/login?next=/manager/jobs/new">Post a job</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="pb-16">
        <h2 id="how-it-works" className="mb-6 text-center text-2xl font-semibold">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title}>
              <Card className="h-full">
                <CardHeader>
                  <Icon className="text-primary size-8" aria-hidden />
                  <CardTitle>
                    {index + 1}. {title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground text-sm">{text}</CardContent>
              </Card>
            </li>
          ))}
        </ol>

        <Alert className="mt-10">
          <ShieldCheck />
          <AlertTitle>Demo data only</AlertTitle>
          <AlertDescription>
            This is a demonstration app. Please upload sample resumes, not real personal data.
            Resumes are processed by {resumeProcessors()}.
          </AlertDescription>
        </Alert>
      </section>
    </div>
  );
}
