import type { Metadata } from "next";
import { ContactLink, LegalPage, type LegalSection } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What HireLoop collects, how it is used, who processes it and how to delete it.",
};

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function PrivacyPage() {
  const sections: LegalSection[] = [
    {
      id: "collect",
      title: "Information we collect",
      content: (
        <ul>
          <li>
            <strong>Sign-in details:</strong> your name, email address and profile picture from your
            Google account. If you sign up with email and password, your email address and password,
            which our sign-in provider stores in hashed form.
          </li>
          <li>
            <strong>Profile:</strong> your role and anything you add, such as phone number,
            headline, LinkedIn and GitHub links, company name, job title or booking link.
          </li>
          <li>
            <strong>Applications:</strong> your resume file, its file name, your cover note and the
            application&apos;s status history.
          </li>
          <li>
            <strong>Hiring content:</strong> job posts, messages, interview invitations, private
            manager notes and searches made by hiring managers.
          </li>
          <li>
            <strong>AI results:</strong> information read from a resume (such as skills and
            experience), match scores, summaries, strengths, gaps and interview questions.
          </li>
          <li>
            <strong>Technical data:</strong> our hosting providers record standard request
            information, such as IP address, time and error details.
          </li>
        </ul>
      ),
    },
    {
      id: "google",
      title: "Google user data",
      content: (
        <>
          <p>
            When you sign in with Google, HireLoop receives only your basic profile information:
            name, email address and profile picture. We use it to create your account, identify you
            in the app and send you notifications about your jobs or applications.
          </p>
          <p>
            We do not request access to your Gmail, Drive, calendar or contacts. We do not sell
            Google user data, use it for advertising or send your Google sign-in details to AI
            providers. HireLoop&apos;s use of information received from Google APIs follows the{" "}
            <External href="https://developers.google.com/terms/api-services-user-data-policy">
              Google API Services User Data Policy
            </External>
            .
          </p>
        </>
      ),
    },
    {
      id: "use",
      title: "How we use information",
      content: (
        <ul>
          <li>To create and secure accounts.</li>
          <li>To publish jobs and deliver applications to the hiring manager who posted them.</li>
          <li>To read resumes and help managers compare applicants with a job.</li>
          <li>To provide messaging, interview invitations and email notifications.</li>
          <li>To prevent abuse, apply usage limits and fix problems.</li>
        </ul>
      ),
    },
    {
      id: "ai",
      title: "AI processing of resumes",
      content: (
        <>
          <p>
            When you apply, your <strong>resume is sent to an AI provider</strong> to read it:
            Google (Gemini API) or Groq, depending on how the service is configured. This includes
            the personal details written in the resume.
          </p>
          <p>
            Before a profile is compared with a job or summarised, we remove details such as your
            name, contact details, links, institution names and graduation years. Automated removal
            can miss details written in free text. The comparison data is processed by Google, and
            by Groq when it is configured. Job posts and managers&apos; search text are also sent to
            these providers.
          </p>
          <p>
            Depending on the plan in use, an AI provider may keep submitted content for a period or
            use it to improve its services. Please read the{" "}
            <External href="https://ai.google.dev/gemini-api/terms">Gemini API terms</External> and{" "}
            <External href="https://groq.com/privacy-policy">Groq privacy policy</External>. Do not
            include information in a resume that you are not comfortable sharing this way.
          </p>
          <p>
            AI results can be wrong. Scores only order a list for review. HireLoop does not
            automatically reject or advance anyone: <strong>people make hiring decisions</strong>.
          </p>
        </>
      ),
    },
    {
      id: "sharing",
      title: "Who can see your information",
      content: (
        <>
          <p>
            The hiring manager for a job you apply to can see your profile, resume, cover note,
            messages and the AI results for your application. Candidates cannot see scores, AI
            analysis, interview questions or manager notes through the app.
          </p>
          <p>We use these services to run HireLoop:</p>
          <ul>
            <li>
              <External href="https://supabase.com/privacy">Supabase</External>: sign-in, database
              and resume file storage.
            </li>
            <li>
              <External href="https://vercel.com/legal/privacy-policy">Vercel</External>: website
              hosting.
            </li>
            <li>
              <External href="https://policies.google.com/privacy">Google</External>: sign-in,
              Gemini AI processing and Gmail delivery of notifications.
            </li>
            <li>
              <External href="https://groq.com/privacy-policy">Groq</External>: AI processing, when
              configured.
            </li>
            <li>
              <External href="https://cal.com/privacy">Cal.com</External>: interview booking. When
              you open a booking calendar, your name and email address are passed to Cal.com to fill
              in the form.
            </li>
          </ul>
          <p>
            These providers may process information in countries other than yours. We may also
            disclose information when the law requires it. We do not sell personal information.
          </p>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies and browser storage",
      content: (
        <p>
          HireLoop uses cookies to keep you signed in and your browser&apos;s local storage to
          remember your light or dark theme. We do not use advertising or analytics cookies. The
          embedded Cal.com calendar may set its own cookies.
        </p>
      ),
    },
    {
      id: "retention",
      title: "Retention and deletion",
      content: (
        <>
          <p>We keep information while your account exists, unless you ask us to remove it.</p>
          <ul>
            <li>
              <strong>Candidates</strong> can delete their account from the Profile page. This
              removes their profile, applications, resume files and conversations from the app.
            </li>
            <li>
              <strong>Withdrawing</strong> an application changes its status but does not delete it.
            </li>
            <li>
              <strong>Hiring managers</strong> can ask us to delete their account and data by email.
            </li>
          </ul>
          <p>
            Emails already delivered, provider backups, logs and copies a hiring manager has
            downloaded are not removed immediately or may be outside our control.
          </p>
        </>
      ),
    },
    {
      id: "security",
      title: "Security",
      content: (
        <p>
          We use encrypted connections, private file storage, short-lived resume links and access
          checks so that people only see what they are allowed to. No online service can guarantee
          complete security.
        </p>
      ),
    },
    {
      id: "rights",
      title: "Your choices and rights",
      content: (
        <p>
          You can edit your profile in the app. Depending on where you live, you may also have the
          right to access, correct, export or delete your information, or to object to how it is
          used. Email us to make a request. You can remove HireLoop&apos;s access to your Google
          account at any time in your{" "}
          <External href="https://myaccount.google.com/connections">
            Google account settings
          </External>
          .
        </p>
      ),
    },
    {
      id: "changes",
      title: "Children and changes",
      content: (
        <p>
          HireLoop is not intended for anyone under 18. We may update this policy and will change
          the date at the top when we do.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact us",
      content: (
        <p>
          Questions or requests about your information: <ContactLink />
        </p>
      ),
    },
  ];

  return (
    <LegalPage
      title="Privacy Policy"
      updated="1 December 2026"
      intro={
        <p>
          HireLoop helps small teams post jobs and review applications with help from AI. This
          policy explains what we collect, why, who processes it and how you can delete it.
        </p>
      }
      sections={sections}
      related={{ href: "/terms", label: "Terms and Conditions" }}
    />
  );
}
