# HireLoop architecture

## Responsibility split

| Concern                   | Tool                                                                 |
| ------------------------- | -------------------------------------------------------------------- |
| All application data      | Prisma, in server code only                                          |
| Sign-in sessions          | `@supabase/ssr` (cookies), refreshed in `src/proxy.ts`               |
| Resume files              | Supabase Storage through the service-role client                     |
| Live updates              | `supabase-js` Realtime in the browser                                |
| Protecting the public API | Row Level Security and revoked privileges                            |
| Authorization             | `src/lib/auth.ts` and `src/lib/authz.ts` in every server entry point |

Prisma connects as the table owner and bypasses RLS. RLS therefore protects only what the browser
can reach directly: Supabase's generated API and Realtime.

## Code layout

```
src/
  app/            routes: (public), (candidate), (manager), auth, onboarding, api
  actions/        server actions: validate, authorize, change data
  components/     UI by feature
  lib/
    auth, authz   who is asking, and what they may touch
    dto           candidate and manager query shapes
    processing    resume pipeline
    ai/           Gemini calls, schemas, retry, redaction, injection patterns
    ranking, skills, status, limits, cal, pdf   pure rules, unit tested
    vectors       the only raw SQL for pgvector
prisma/           schema, migrations, seed
supabase/rls.sql  policies, grants, publication, bucket
```

## Data model

```mermaid
erDiagram
  profiles ||--o{ jobs : "manager posts"
  profiles ||--o{ applications : "candidate sends"
  jobs ||--o{ applications : receives
  applications ||--|| conversations : has
  applications ||--o{ interview_question_sets : has
  conversations ||--o{ messages : contains

  profiles {
    uuid id PK "equals auth.users.id"
    role role "set once"
    text email UK
  }
  jobs {
    uuid id PK
    text slug UK
    uuid manager_id FK
    job_status status
    text_array required_skills
    vector embedding "768"
  }
  applications {
    uuid id PK
    uuid job_id FK "unique with candidate_id"
    uuid candidate_id FK
    application_status status
    processing_status processing_status
    jsonb parsed_profile
    float overall_score
    text manager_notes
    vector embedding "768"
  }
  conversations {
    uuid id PK
    uuid application_id FK "unique"
    uuid manager_id
    uuid candidate_id
    timestamptz manager_last_read_at
    timestamptz candidate_last_read_at
  }
  messages {
    uuid id PK "chosen by the sender for idempotency"
    uuid conversation_id FK
    uuid sender_id "null for system notes"
    message_type type
    jsonb meta
  }
```

All tables and columns are snake_case because Realtime filters and RLS SQL refer to them. Timestamps
are `timestamptz`, so Realtime payloads carry a time zone. `profiles.id` has no foreign key to the
`auth` schema, which does not exist in Prisma's shadow database.

## From application to ranking

```mermaid
sequenceDiagram
  participant C as Candidate
  participant API as POST /api/applications
  participant DB as Postgres
  participant S as Storage
  participant W as processing (after)
  participant G as Gemini
  participant M as Manager

  C->>API: PDF and cover note
  API->>API: origin, role, size, magic bytes
  API->>DB: lock, check duplicate and limit, create PENDING and conversation
  API->>S: upload {candidateId}/{applicationId}.pdf
  API-->>C: 201 Created
  API->>W: after()
  W->>DB: claim (PROCESSING, attempt + 1)
  DB-->>M: Realtime event, page refreshes
  W->>S: download PDF
  W->>G: extract profile (PDF, or unpdf text if rejected)
  W->>W: remove personal details
  W->>G: embed resume
  W->>DB: store vector, cosine similarity to job
  W->>W: compute scores in code
  W->>G: summary, strengths, gaps
  W->>DB: save, READY
  DB-->>M: Realtime event
  W-->>M: email "new applicant, log in to view"
```

### Reliability

- **Idempotent claim.** One conditional update takes ownership, so two triggers cannot process the
  same application. Final writes match the attempt number, so a slow, superseded run changes nothing.
- **Time budget.** The pipeline stops starting work after 52 seconds so it can record a failure
  inside the 60 second function limit. A run older than 90 seconds counts as stuck and can be retried.
- **Retries.** 429 and 5xx responses are retried up to three attempts with exponential backoff. The
  SDK's own retries are disabled to avoid multiplying them.
- **Failures** store a short safe message. The manager can reprocess five times.

## AI calls

All use the Gemini Interactions API with `response_format` (JSON schema generated from zod),
`thinking_level: "low"` and `store: false`.

| Call      | Input                                   | Output                          |
| --------- | --------------------------------------- | ------------------------------- |
| Extract   | The PDF (or its text)                   | Profile and `suspiciousContent` |
| Embed     | Job text, or redacted resume text       | 768-dimension unit vector       |
| Explain   | Job and redacted profile                | Summary, strengths, gaps        |
| Questions | Job, redacted profile, gaps (on demand) | Eight questions                 |

## Realtime and chat

The browser subscribes to Postgres Changes on `messages` (filtered by conversation) and on
`applications`. RLS decides which rows each user receives: participants for messages, the owning
manager for applications. Candidates never receive application rows; they learn about status changes
from SYSTEM messages.

Lists and dashboards treat an event only as a signal to re-render on the server, so data always passes
through the authorized queries. The chat shows new rows immediately, merges them with server history
by message id, and refetches after reconnecting. The candidate's status badge and timeline are
updated from the same system messages, and the unread badge fetches only a number from
`/api/unread`.

## Speed

- Pages verify the session token locally (`getClaims`); actions that change data also ask the Auth
  server.
- Idle database connections are kept (five minutes locally, 30 seconds on Vercel), related rows are
  loaded in one statement (Prisma `relationJoins`), and independent queries run together.
- The browser reuses a visited page for 30 seconds. If an event reported a change since the page was
  first shown, it is refreshed in the background on return.
- A status change is shown optimistically and reverts if saving fails.

The `applications` policy calls `private.manages_job()`, a security definer function. A plain
subquery on `jobs` inside the policy would itself be filtered by RLS on `jobs`, which has no policy,
and would match nothing.
