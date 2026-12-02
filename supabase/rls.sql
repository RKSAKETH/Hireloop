-- Row Level Security, grants, Realtime publication and the resume bucket.
-- Idempotent: safe to run again after every migration with `npm run db:rls`.
--
-- Kept out of Prisma migrations because the `auth` schema, the `storage` schema and
-- the `supabase_realtime` publication do not exist in shadow databases.
--
-- Prisma connects as the table owner, which bypasses RLS, so nothing here affects
-- application queries. These rules protect Supabase's auto-generated API and Realtime.

-- 1. Deny by default: enable RLS on every table, including Prisma's bookkeeping table,
--    which also lives in `public` and would otherwise be readable with the anon key.
alter table public.profiles                enable row level security;
alter table public.jobs                    enable row level security;
alter table public.applications            enable row level security;
alter table public.interview_question_sets enable row level security;
alter table public.interview_scores        enable row level security;
alter table public.interview_bookings      enable row level security;
alter table public.conversations           enable row level security;
alter table public.messages                enable row level security;
alter table if exists public._prisma_migrations enable row level security;

-- 2. Table privileges: second layer under RLS. The API roles get nothing except the
--    three reads Realtime needs. (New Supabase projects no longer grant these
--    automatically, so the grants must be explicit.)
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.conversations, public.messages, public.applications to authenticated;

-- 3. Helper for the applications policy. A subquery inside a policy is itself subject
--    to RLS, and `jobs` has no SELECT policy, so a plain `exists (select ... from jobs)`
--    would never match. A security definer function in a non-exposed schema reads
--    `jobs` on the policy's behalf and answers only yes or no for the current user.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.manages_job(target_job_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.jobs j
    where j.id = target_job_id and j.manager_id = (select auth.uid())
  );
$$;

revoke all on function private.manages_job(uuid) from public;
grant execute on function private.manages_job(uuid) to authenticated;

-- 4. Realtime-only SELECT policies. There are no INSERT, UPDATE or DELETE policies:
--    every write goes through server code.
drop policy if exists "participants read conversations" on public.conversations;
create policy "participants read conversations" on public.conversations
  for select to authenticated
  using ((select auth.uid()) in (manager_id, candidate_id));

drop policy if exists "participants read messages" on public.messages;
create policy "participants read messages" on public.messages
  for select to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id
      and (select auth.uid()) in (c.manager_id, c.candidate_id)
  ));

-- Managers only. Candidates must NOT read applications: rows hold scores and notes.
drop policy if exists "managers read own applications" on public.applications;
create policy "managers read own applications" on public.applications
  for select to authenticated
  using (private.manages_job(job_id));

-- 5. Realtime publication (guarded against duplicates)
do $$ begin
  begin alter publication supabase_realtime add table public.messages;     exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.applications; exception when duplicate_object then null; end;
end $$;

-- 6. Private resume bucket. No storage policies exist, so only the service-role key
--    (server code) can read or write it. Size and type limits back up the app checks.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 4194304, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
