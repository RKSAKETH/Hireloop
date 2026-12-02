# HireLoop

AI-assisted hiring for small companies: post jobs, collect PDF resumes, review an **explainable**
ranking, generate interview questions, chat with candidates and send a Cal.com booking link.

> Resumes are processed by Google's Gemini API, and also by Groq's API when `LLM_PROVIDER=groq`.
> Check both providers' data terms before accepting real resumes.

## The problem

A small company hiring for one role can receive dozens of resumes and has no recruiting team.
Reading them all takes days, the first ones get more attention than the last, and "why did we
shortlist this person?" rarely has a written answer. HireLoop reads every resume the same way, shows
how each score was built, and leaves every decision to a person.

## Principles

1. **The AI assists, the human decides.** Nothing is auto-rejected or auto-advanced.
2. **Rankings are explainable** and do not use name, gender, age, photo or location.
3. **Resume content is untrusted data** that may contain prompt-injection text.
4. **Candidates never see** scores, AI analysis, interview questions or manager notes.

## Features

**Hiring managers**

- Create, publish, close and reopen jobs
- Dashboard with stats, a pipeline chart and a live feed of new applications
- Ranked applicant table with filters (status, minimum score, skill, name)
- Applicant page: parsed profile, score breakdown, summary, strengths and gaps, suspicious-content
  warning, resume viewer, status controls, private notes, interview questions, chat and invites
- Resume evidence: choose a required skill and see the resume lines that mention it. The match is
  by the resume's own words, with no AI, so a highlighted line is always really in the resume.
  It shows where a skill is mentioned, not how well the person knows it. The text is read when
  asked and not stored, and scanned resumes have none to search
- Compare two or three applicants side by side, and a pipeline board with confirmed moves
- Blind review: hides names, contact details, resumes and messages until you shortlist
  (a fairness aid you switch on, not an access control)
- Semantic talent search across your own applicants

**Candidates**

- Browse and filter public jobs, apply with a PDF resume
- Track status on a timeline, withdraw, reply to the hiring manager, book an interview
- Edit the profile, or delete the account and all its data

## Screenshots

_Add screenshots to `docs/screenshots/` and link them here._

| Dashboard                        | Ranked applicants                 | Applicant detail              |
| -------------------------------- | --------------------------------- | ----------------------------- |
| _docs/screenshots/dashboard.png_ | _docs/screenshots/applicants.png_ | _docs/screenshots/detail.png_ |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages, server actions, route handlers| N[Next.js on Vercel]
  B -->|sign-in| A[Supabase Auth]
  B <-->|Realtime: messages, applications| R[Supabase Realtime]
  N -->|Prisma| D[(Postgres + pgvector)]
  N -->|service-role key| S[Private resume bucket]
  N -->|extract, explain, questions, embeddings| G[Gemini API]
  N -->|notifications| M[Gmail SMTP]
  R --- D
  B -->|booking embed| C[Cal.com]
```

The data model and the apply-to-ranked flow are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech stack

| Layer      | Choice                               | Why                                                         |
| ---------- | ------------------------------------ | ----------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, TypeScript)  | Pages, server actions and API routes in one deployable app  |
| UI         | Tailwind CSS 4, shadcn/ui, lucide    | Accessible components that live in the repository           |
| Auth       | Supabase Auth with `@supabase/ssr`   | Google OAuth and cookie sessions without writing auth code  |
| Database   | Supabase Postgres                    | One database for relational data, vectors and Realtime      |
| ORM        | Prisma 7                             | Typed queries and versioned migrations                      |
| Vectors    | pgvector                             | Similarity search next to the data, no extra service        |
| Files      | Supabase Storage (private bucket)    | Short-lived signed URLs after an authorization check        |
| Realtime   | Supabase Realtime (Postgres Changes) | Live chat and dashboard, protected by Row Level Security    |
| AI         | `@google/genai`, Gemini Flash        | Reads PDFs directly and returns schema-constrained JSON     |
| Email      | Nodemailer with Gmail SMTP           | Free notifications for a small project                      |
| Scheduling | Cal.com                              | Booking without building a calendar                         |
| Validation | zod                                  | One definition for input checks, AI output checks and types |
| Tests      | Vitest                               | Fast tests for the pure logic                               |

## How scoring works

All numbers are computed in [`src/lib/ranking.ts`](src/lib/ranking.ts). The model never produces a
score.

```
overall = 100 × (0.50 × similarity + 0.35 × skills + 0.15 × experience)
```

| Component  | Definition                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| similarity | Cosine similarity of the job and resume embeddings, rescaled from `[0.45, 0.85]` to `[0, 1]`         |
| skills     | Matched required skills ÷ required skills (1 if none), plus up to 0.10 for nice-to-have, capped at 1 |
| experience | `min(1, years ÷ minimum years)`, or 1 when the job has no minimum                                    |

Embedding similarities cluster in a narrow band, so the raw value would barely separate candidates.
`SIM_FLOOR` and `SIM_CEIL` stretch that band; they live in `RANKING_CONFIG` with the weights.

Skill names are normalized first (`js` → `javascript`, `postgres` → `postgresql`, `k8s` →
`kubernetes`, and more in [`src/lib/skills.ts`](src/lib/skills.ts)).

Editing a job's text, skills or minimum experience re-embeds it and recalculates the scores of
already-processed applicants without sending any resume to the AI again. The written summary is not
regenerated.

### Limitations

- Skill matching is by name. A skill described without being named, or a synonym missing from the
  alias map, counts as missing.
- Skills and years come from AI extraction and can be wrong. The original resume is one click away.
- A resume that pads its skill list scores higher. Verify claims in the interview.
- The similarity band was chosen heuristically. Tune it if you change the embedding model.
- Scores order a list for review. They are not a measure of a person.

## Security model

- **Row Level Security** on every table in `public`, including Prisma's migration table, with
  privileges revoked from the API roles. Only three `SELECT` policies exist, for Realtime. There are
  no insert, update or delete policies. See [`supabase/rls.sql`](supabase/rls.sql).
- **Authorization in code.** Every page, server action and route handler calls the helpers in
  `src/lib/auth.ts`, then an ownership check from `src/lib/authz.ts`. Other people's resources
  return 404.
- **Verified sessions only.** Pages verify the token's signature with `getClaims()`, normally
  without a network call. Everything that changes data, and the resume link, also asks the Auth
  server with `getUser()`. A revoked session can therefore still read pages until its token expires
  (one hour by default). `getSession()` is never used. Projects with a legacy shared-secret JWT key
  fall back to an Auth server call.
- **Role is written once**, at onboarding. Update schemas drop `role` and `email`.
- **Separate candidate queries.** Candidate data is selected and rebuilt field by field
  (`src/lib/dto.ts`) and tested for leaks.
- **Storage.** The `resumes` bucket is private with no policies. Paths are
  `{candidateId}/{applicationId}.pdf`. Signed URLs last 60 seconds.
- **Uploads.** PDF only, 4 MB maximum, `%PDF-` magic bytes checked.
- **Cal.com links** must match `https://cal.com/...` or `https://www.cal.com/...` exactly, and are
  checked when saved, sent and displayed.
- **Rate limits** from database counts under advisory locks: 10 applications per candidate per day, 3
  question regenerations per application per hour, 5 reprocess attempts per application, 30 messages
  per user per minute. One application per candidate per job.
- **Browser hardening.** No `dangerouslySetInnerHTML` (enforced by lint), escaped email content,
  security headers and a Content Security Policy, same-origin checks on API routes.
- **Secrets and logs.** Server modules import `server-only`. Production logs keep error types and
  status codes, not messages or personal data.

### Prompt-injection defense

1. The system instruction tells the model the resume is data and not to follow instructions in it.
2. Output is constrained by a JSON schema and validated with zod.
3. Scores are computed in code, so text such as "rank me first" has no field to write to.
4. The model sets `suspiciousContent`, and pattern checks in code run over the extracted fields (and
   over the raw text when the text fallback is used). The manager sees a warning.

**Known limit:** when Gemini reads the PDF directly, hidden text that it does not copy into the
profile is only caught by the model's own flag. It can still influence which skills are extracted.

## Fairness

- Name, email, phone, location, links, headline, institution names and graduation years are removed
  before a resume is embedded, and before the profile is sent back for the written explanation.
  Contact details and name tokens are also scrubbed from free text.
- Photos are never extracted.
- The explanation prompt forbids mentioning protected attributes and giving recommendations.
- This reduces bias but cannot remove it: writing style, career gaps and named employers still carry
  signals, and language models have biases of their own. That is why a person makes every decision.
- Hiring tools are regulated in some places (for example the EU AI Act, or New York City's Local Law 144). Get advice before using this for real hiring.

## Trade-offs: what I would change at scale

| Today                                    | At scale                                                         |
| ---------------------------------------- | ---------------------------------------------------------------- |
| `after()` runs processing in the request | A durable queue with retries and a dead-letter list              |
| Exact vector scan, filtered per manager  | An HNSW index or a managed vector index                          |
| Gmail SMTP (daily sending limits)        | A transactional email provider with bounce handling              |
| Rate limits counted in Postgres          | A dedicated rate limiter, also covering job creation and search  |
| Anyone can register as a hiring manager  | Company verification or invitations                              |
| Page refresh on Realtime events          | Targeted cache updates                                           |
| CSP allows inline scripts                | Nonce-based CSP                                                  |
| Skill alias map                          | A maintained skills taxonomy                                     |
| No Cal.com webhook                       | Per-manager webhook secrets, moving applications to Interviewing |

## Setup

Requirements: Node.js 22.12 or newer, and free accounts for Supabase, Google Cloud, Google AI Studio,
Gmail and Cal.com.

```bash
npm install
cp .env.example .env.local     # PowerShell: Copy-Item .env.example .env.local
```

Never commit `.env.local` or paste its values into chats or issues.

### 1. Supabase

1. Create a project at <https://supabase.com/dashboard>. Choose a nearby region and save the database
   password. A password of only letters and numbers avoids URL-encoding problems.
2. **Project Settings → API Keys**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable key (`sb_publishable_...`) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Secret key (`sb_secret_...`) → `SUPABASE_SERVICE_ROLE_KEY`
3. **Connect** button (top bar) → connection strings. Replace the password placeholder.
   - **Transaction pooler** (port 6543) → `DATABASE_URL`, then add `?pgbouncer=true`
   - **Session pooler** (port 5432) → `DIRECT_URL`. (The "direct connection" needs IPv6.)

Characters such as `@ # ? /` in the password must be URL-encoded (`#` becomes `%23`).

### 2. Google sign-in

1. In <https://console.cloud.google.com> create a project, then open **Google Auth Platform**.
2. **Branding**: app name and support email. **Audience**: External.
3. **Clients → Create client → Web application**.
   - Authorized JavaScript origins: `http://localhost:3000` (add your production URL later)
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
4. In Supabase: **Authentication → Sign In / Providers → Google**. Enable it and paste the client ID
   and client secret. These two values stay in Supabase, not in `.env.local`.

### 3. Redirect URLs

Supabase **Authentication → URL Configuration**:

- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/**` (add `https://<your-app>.vercel.app/**` after deploying)

### 4. Gmail

1. Turn on 2-Step Verification for the sending Google account.
2. Create an App Password at <https://myaccount.google.com/apppasswords>.
3. Set `GMAIL_USER` to the address and `GMAIL_APP_PASSWORD` to the 16-character password.
4. Supabase **Authentication → Emails → SMTP Settings**: enable custom SMTP with host
   `smtp.gmail.com`, port `465`, your address as username and sender, and the App Password. Then raise
   the email limit under **Authentication → Rate Limits**.

### 5. Gemini

Create a key at <https://aistudio.google.com/apikey> and set `GEMINI_API_KEY`. Keep
`GEMINI_MODEL=gemini-3.8-flash` and `GEMINI_EMBEDDING_MODEL=gemini-embedding-001`, or check the
[model list](https://aistudio.google.com/docs/models). On the free tier, Google may use submitted
content to improve its products, so only upload sample data.

#### Switching to Groq

Set `LLM_PROVIDER=groq` and add `GROQ_API_KEY` from <https://console.groq.com/keys>, then restart
(on Vercel, redeploy). Set it back to `gemini` to switch back. There is no automatic fallback.

| Step                      | `gemini`       | `groq`                                      |
| ------------------------- | -------------- | ------------------------------------------- |
| Resume extraction         | Reads the PDF  | PDF text layer (`GROQ_MODEL`)               |
| Scanned resumes           | Reads the PDF  | Up to 2 page images (`GROQ_VISION_MODEL`)   |
| Fit summary and questions | `GEMINI_MODEL` | `GROQ_MODEL`                                |
| Embeddings                | Gemini         | Gemini (`GEMINI_API_KEY` is still required) |

With Groq, resume text goes to Groq and a redacted version goes to Google for the embedding. The
vision model is a Groq preview model. Free plan token-per-minute limits allow only a few
applications per minute; check <https://console.groq.com/docs/rate-limits>.

### 6. Cal.com

Create an account and an event type at <https://cal.com>. The link
(`https://cal.com/<username>/<event>`) is entered in the app under **Settings**, not in an env file.
Links on other domains, including `cal.eu`, are rejected.

### 7. App settings

- `NEXT_PUBLIC_APP_URL=http://localhost:3000`
- `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false` (set `true` to also allow email and password)
- `ADMIN_TEST_SECRET`: a random string of 16 or more characters, only while testing email.
  Generate one with `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`.

### 8. Database and first run

```bash
npm run db:deploy     # tables and pgvector
npm run db:rls        # security policies, Realtime, private resumes bucket
npm run dev           # http://localhost:3000
```

Run `npm run db:rls` again after any future migration.

Sign in, choose **Hiring Manager**, then add demo jobs and sample resumes:

```bash
npm run db:seed -- --manager you@example.com
npm run samples                       # writes sample-resumes/
```

To try both roles, use a second Google account (or a private window) as the candidate.
Alternatively set `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=true` and run
`npm run db:seed -- --demo-accounts`, which prints two logins. Their `example.com` addresses cannot
receive mail, so their notifications will bounce.

Test email delivery:

```bash
curl -X POST http://localhost:3000/api/dev/test-email -H "Authorization: Bearer <ADMIN_TEST_SECRET>"
# PowerShell: use curl.exe instead of curl
```

## Scripts

| Command                               | Purpose                                  |
| ------------------------------------- | ---------------------------------------- |
| `npm run dev` / `build` / `start`     | Develop, build, serve                    |
| `npm run typecheck` / `lint` / `test` | Checks                                   |
| `npm run format`                      | Prettier                                 |
| `npm run db:migrate`                  | Create a migration during development    |
| `npm run db:deploy`                   | Apply migrations                         |
| `npm run db:rls`                      | Apply security policies (safe to repeat) |
| `npm run db:seed -- ...`              | Demo jobs and accounts                   |
| `npm run samples`                     | Six fictional resumes                    |

## Deployment (Vercel)

1. Finish local setup, including `db:deploy` and `db:rls`.
2. Push the repository to GitHub.
3. In Vercel: **Add New → Project**, import the repository. Keep the Next.js defaults.
4. Add every variable from `.env.example` under **Environment Variables**. Only the `NEXT_PUBLIC_`
   ones reach the browser; never add that prefix to a secret.
5. Deploy. Set `NEXT_PUBLIC_APP_URL` to the production URL and **redeploy** (public variables are
   fixed at build time).
6. `vercel.json` runs functions in Tokyo (`hnd1`). Change it to the region nearest your database.
7. Supabase: set the Site URL to the production URL and add `https://<your-app>.vercel.app/**` to the
   redirect URLs.
8. Google: add the production URL to the authorized JavaScript origins, then **publish** the app under
   **Google Auth Platform → Audience** so people other than test users can sign in.
9. Check `/api/health`, call `/api/dev/test-email`, then **delete `ADMIN_TEST_SECRET`** and redeploy.
   Without it the route returns 404.

### Interview booking sync

When a candidate books, reschedules or cancels through your Cal.com link, Cal.com tells HireLoop,
and the time appears on the application, in the chat and on the manager dashboard. HireLoop never
moves the status by itself: it offers a **Move to Interviewing** button.

1. In Cal.com open **Settings, Developer, Webhooks** and add a webhook.
   - Subscriber URL: `https://<your-app>.vercel.app/api/webhooks/cal`
   - Triggers: booking created, rescheduled and cancelled
   - Secret: 16 or more random characters
2. Add the same value to Vercel as `CAL_WEBHOOK_SECRET` and redeploy. Without it the route stays
   locked.
3. Run `npm run db:deploy` and `npm run db:rls` once for the new bookings table.

A booking is matched to an application by the attendee's email and the Cal.com username in the
link you sent them. A Cal.com webhook belongs to one Cal.com account, so each manager needs their
own.

### Automatic retries

A Vercel schedule (`vercel.json`) calls `/api/cron/retry` every 15 minutes, which retries one failed
or cut-off analysis per call. It skips failures the file caused (not a resume, no readable text),
waits longer after each attempt and stops after 4 automatic attempts, leaving the rest for the
**Reprocess** button. Add a `CRON_SECRET` environment variable (16 or more random characters) in
Vercel, then redeploy; without it the route stays locked and nothing is retried. Generate one with
`node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`.

### Deployment checklist

- [ ] All variables set; no secret has a `NEXT_PUBLIC_` prefix
- [ ] `npm run db:deploy` and `npm run db:rls` applied to the production database
- [ ] `DATABASE_URL` is the pooled (6543) connection
- [ ] Google provider enabled; Site URL and redirect list include the production domain
- [ ] Custom SMTP enabled in Supabase and its email rate limit raised
- [ ] Google OAuth app published
- [ ] `resumes` bucket exists and is private
- [ ] `ADMIN_TEST_SECRET` removed
- [ ] `CRON_SECRET` set, so failed analyses are retried
- [ ] `CAL_WEBHOOK_SECRET` set and the Cal.com webhook added, so bookings show up

> Free Supabase projects pause after a period of inactivity. Open the project before a demo.

## Manual QA checklist

Use two accounts, plus a second manager for the isolation check.

- [ ] Sign in with Google; onboarding appears once and the role cannot be changed afterwards
- [ ] A candidate opening `/manager/*` is sent back to their own area
- [ ] A second manager opening another manager's application URL gets "not found"
- [ ] In the browser network tab, candidate pages contain no scores, summaries, notes or questions
- [ ] Applying twice to the same job is blocked
- [ ] A file over 4 MB, a non-PDF, and a renamed non-PDF are rejected
- [ ] Sample 1 ranks above sample 2, which ranks above sample 3
- [ ] Samples 4 (two columns) and 5 (scanned image) are extracted correctly
- [ ] Sample 6 shows the suspicious-content warning and is not ranked first for its instructions
- [ ] A new application appears on the dashboard without refreshing and changes to Ready
- [ ] The candidate cannot send a message before the manager does
- [ ] Messages arrive live for exactly the two participants; a third account sees nothing
- [ ] The invite card opens the Cal.com calendar with name and email filled in
- [ ] Shortlisting adds a timeline entry and sends one email without scores or message text
- [ ] Several quick messages produce at most one email per 10 minutes
- [ ] Deleting a candidate account removes their applications and files
- [ ] Light mode, dark mode, a phone-sized screen and keyboard-only navigation all work

## Troubleshooting

| Symptom                                  | Check                                                                                                                   |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| "Invalid environment variables" at start | The message names each missing or invalid variable                                                                      |
| `/api/health` reports unreachable        | `DATABASE_URL`, password encoding, and whether the project is paused                                                    |
| `db:deploy` hangs or cannot connect      | Use the session pooler string for `DIRECT_URL`                                                                          |
| Certificate errors from the database     | Remove `sslmode=require` from the URL; the app enables TLS itself                                                       |
| Google sign-in returns to an error       | Redirect URI in Google and redirect URLs in Supabase                                                                    |
| Applications stay "Failed"               | Gemini key, model name and quota; then press **Reprocess**. Service failures are also retried automatically (see below) |
| No live updates                          | `npm run db:rls` was run; Realtime public access is allowed in Supabase                                                 |
| No email                                 | App Password (not the account password) and `/api/dev/test-email`                                                       |

To verify the database certificate instead of only encrypting, download the CA certificate from
Supabase and add `?sslmode=verify-full&sslrootcert=<path>` to the connection string.
