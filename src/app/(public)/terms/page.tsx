import type { Metadata } from "next";
import Link from "next/link";
import { ContactLink, LegalPage, type LegalSection } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "The rules for using HireLoop as a candidate or a hiring manager.",
};

export default function TermsPage() {
  const sections: LegalSection[] = [
    {
      id: "acceptance",
      title: "Accepting these terms",
      content: (
        <p>
          By using HireLoop you agree to these terms and acknowledge the{" "}
          <Link href="/privacy">Privacy Policy</Link>. If you do not agree, do not use the service.
          You must be at least 18 and, if you act for a company, allowed to act for it.
        </p>
      ),
    },
    {
      id: "service",
      title: "The service",
      content: (
        <p>
          HireLoop lets hiring managers post jobs, review applications and message candidates, and
          lets candidates apply with a PDF resume. It is not a recruiter or employment agency, is
          not a party to any hiring arrangement and does not promise a job or a suitable candidate.
          Features may change, and the service may be interrupted or discontinued.
        </p>
      ),
    },
    {
      id: "accounts",
      title: "Accounts",
      content: (
        <p>
          Give accurate information and keep your sign-in account secure. You are responsible for
          activity under your account. Your role, candidate or hiring manager, is chosen at setup
          and cannot be changed afterwards.
        </p>
      ),
    },
    {
      id: "candidates",
      title: "Candidates",
      content: (
        <ul>
          <li>Upload only your own resume, and keep it truthful.</li>
          <li>
            Applying shares your resume and details with the hiring manager and with the AI
            providers described in the Privacy Policy.
          </li>
          <li>
            HireLoop does not verify job posts or employers. Never pay to apply, and be careful
            about sharing sensitive information in messages.
          </li>
        </ul>
      ),
    },
    {
      id: "managers",
      title: "Hiring managers",
      content: (
        <ul>
          <li>Post only genuine, lawful and non-discriminatory jobs.</li>
          <li>
            Use candidate information only to hire for the job applied to. Protect it, and delete
            copies you no longer need.
          </li>
          <li>
            You are responsible for your hiring decisions and for following employment,
            anti-discrimination, privacy and automated decision-making laws, including any notice or
            audit duties.
          </li>
        </ul>
      ),
    },
    {
      id: "ai",
      title: "AI assistance",
      content: (
        <p>
          Scores, summaries, skill matches and interview questions are produced with automated
          tools. They can be incomplete, biased or wrong. Treat them as an aid, check the original
          resume, and <strong>do not rely on them as the only basis for any decision</strong> about
          a person.
        </p>
      ),
    },
    {
      id: "conduct",
      title: "Acceptable use",
      content: (
        <>
          <p>You must not:</p>
          <ul>
            <li>break the law, impersonate others or post false or offensive content;</li>
            <li>upload malware or content you have no right to share;</li>
            <li>send spam, harass people or collect personal information for other purposes;</li>
            <li>
              hide instructions in a resume or other content to manipulate the AI or rankings;
            </li>
            <li>
              access other people&apos;s data, get around usage limits, or probe or disrupt the
              service.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "content",
      title: "Your content",
      content: (
        <p>
          You keep ownership of what you submit. You give us permission to store, process, display
          and send it only as needed to run HireLoop, including processing by the providers listed
          in the Privacy Policy. You confirm that you have the right to submit it.
        </p>
      ),
    },
    {
      id: "third-parties",
      title: "Third-party services",
      content: (
        <p>
          Sign-in, hosting, AI processing, email and interview booking rely on other companies, such
          as Google, Supabase, Vercel, Groq and Cal.com. Their own terms apply, and we are not
          responsible for their services.
        </p>
      ),
    },
    {
      id: "ending",
      title: "Suspension and ending use",
      content: (
        <p>
          You may stop using HireLoop at any time. Candidates can delete their account from the
          Profile page; hiring managers can ask us by email. We may limit, suspend or remove
          accounts or content that break these terms or put the service or other people at risk.
        </p>
      ),
    },
    {
      id: "liability",
      title: "Disclaimers and liability",
      content: (
        <p>
          HireLoop is provided &quot;as is&quot; and &quot;as available&quot;, without warranties.
          To the extent the law allows, we are not liable for indirect or consequential loss, lost
          opportunities, hiring outcomes, lost data or the conduct of users. Keep your own copies of
          anything important. Nothing in these terms limits rights or liability that cannot be
          limited by law.
        </p>
      ),
    },
    {
      id: "changes",
      title: "Changes to these terms",
      content: (
        <p>
          We may update these terms and will change the date at the top when we do. Continuing to
          use HireLoop after an update means you accept it.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact us",
      content: (
        <p>
          Questions about these terms: <ContactLink />
        </p>
      ),
    },
  ];

  return (
    <LegalPage
      title="Terms and Conditions"
      updated="1 December 2026"
      intro={<p>These terms apply to everyone who uses HireLoop. Please read them first.</p>}
      sections={sections}
      related={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
