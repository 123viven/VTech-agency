-- VTech Enterprise initial schema for Supabase.
-- Apply via Supabase SQL Editor or Supabase CLI after creating a project.
-- Never disable RLS in production. Test all policies with separate accounts.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'client' check (role in ('client','expert','admin')),
  headline text not null default '',
  bio text not null default '',
  skills text[] not null default '{}',
  portfolio_url text,
  availability text not null default 'not_specified' check (availability in ('available','busy','not_specified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(title) between 4 and 120),
  service_type text not null,
  budget_range text not null default 'Not sure yet',
  timeline text not null default 'Flexible',
  description text not null check (char_length(description) between 20 and 5000),
  status text not null default 'submitted' check (status in ('submitted','reviewing','matched','in_progress','completed','cancelled')),
  assigned_expert_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  expert_id uuid not null references public.profiles(id) on delete cascade,
  message text not null default '' check (char_length(message) <= 3000),
  status text not null default 'pending' check (status in ('pending','shortlisted','accepted','declined','withdrawn')),
  created_at timestamptz not null default now(),
  unique(project_id, expert_id)
);

create table if not exists public.project_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);

create table if not exists public.project_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete restrict,
  expert_id uuid not null references public.profiles(id) on delete restrict,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists projects_client_id_idx on public.projects(client_id);
create index if not exists projects_status_idx on public.projects(status);
create index if not exists applications_expert_id_idx on public.project_applications(expert_id);
create index if not exists messages_project_id_idx on public.project_messages(project_id);

-- Create a least-privilege profile for every newly created auth user.
-- Signup metadata may request only client or expert; it can never grant admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'requested_role', 'client');
  if requested_role not in ('client','expert') then
    requested_role := 'client';
  end if;
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name',''), requested_role)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();
drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
for each row execute procedure public.set_updated_at();

-- Helper function: check whether current user has admin role.
-- The profile table RLS policy below permits users to read their own profile
-- and admins to read profiles; this SECURITY DEFINER helper avoids recursion.
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_applications enable row level security;
alter table public.project_messages enable row level security;
alter table public.project_reviews enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: users can read their own profile. Public expert directory is
-- intentionally NOT exposed by this initial secure schema.
create policy "profiles_select_own_or_admin" on public.profiles
for select to authenticated using (id = (select auth.uid()) or public.is_admin());

create policy "profiles_update_own_or_admin" on public.profiles
for update to authenticated using (id = (select auth.uid()) or public.is_admin())
with check (
  public.is_admin()
  or (
    id = (select auth.uid())
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  )
);

-- Clients see their own projects. Assigned experts see only assigned projects.
create policy "projects_select_participant_or_admin" on public.projects
for select to authenticated using (
  client_id = (select auth.uid())
  or assigned_expert_id = (select auth.uid())
  or public.is_admin()
);

create policy "projects_insert_own_client" on public.projects
for insert to authenticated with check (
  client_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'client')
);

create policy "projects_update_client_or_admin" on public.projects
for update to authenticated using (client_id = (select auth.uid()) or public.is_admin())
with check (client_id = (select auth.uid()) or public.is_admin());

-- Experts can apply only as themselves. Project visibility for experts is
-- limited to projects they are assigned to; an application does not expose
-- the full project description to every expert.
create policy "applications_select_participant_or_admin" on public.project_applications
for select to authenticated using (
  expert_id = (select auth.uid())
  or public.is_admin()
  or exists (select 1 from public.projects p where p.id = project_id and p.client_id = (select auth.uid()))
);

create policy "applications_insert_as_expert" on public.project_applications
for insert to authenticated with check (
  expert_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'expert')
  and exists (select 1 from public.projects p where p.id = project_id and p.status in ('submitted','reviewing'))
);

create policy "applications_update_participant_or_admin" on public.project_applications
for update to authenticated using (
  expert_id = (select auth.uid())
  or public.is_admin()
  or exists (select 1 from public.projects p where p.id = project_id and p.client_id = (select auth.uid()))
) with check (
  expert_id = (select auth.uid()) or public.is_admin()
  or exists (select 1 from public.projects p where p.id = project_id and p.client_id = (select auth.uid()))
);

create policy "messages_select_project_participants" on public.project_messages
for select to authenticated using (
  public.is_admin()
  or exists (
    select 1 from public.projects p where p.id = project_id
    and (p.client_id = (select auth.uid()) or p.assigned_expert_id = (select auth.uid()))
  )
);

create policy "messages_insert_project_participants" on public.project_messages
for insert to authenticated with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.projects p where p.id = project_id
    and (p.client_id = (select auth.uid()) or p.assigned_expert_id = (select auth.uid()))
  )
);

create policy "reviews_select_public_or_participant" on public.project_reviews
for select to authenticated using (
  public.is_admin()
  or client_id = (select auth.uid())
  or expert_id = (select auth.uid())
);

create policy "reviews_insert_project_client" on public.project_reviews
for insert to authenticated with check (
  client_id = (select auth.uid())
  and exists (
    select 1 from public.projects p
    where p.id = project_id and p.client_id = (select auth.uid())
      and p.assigned_expert_id = expert_id and p.status = 'completed'
  )
);

create policy "audit_logs_select_admin" on public.audit_logs
for select to authenticated using (public.is_admin());

-- No client-side inserts/updates/deletes on audit_logs. Use trusted server
-- functions for audit events. Add storage policies before enabling uploads.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.projects to authenticated;
grant select, insert, update on public.project_applications to authenticated;
grant select, insert on public.project_messages to authenticated;
grant select, insert on public.project_reviews to authenticated;
grant select on public.audit_logs to authenticated;

-- IMPORTANT: Before production:
-- 1. Verify policies with two clients, two experts, and an admin test account.
-- 2. Create the first admin only via a trusted SQL/editor operation after verifying identity:
--    update public.profiles set role = 'admin' where id = '<verified-auth-user-uuid>';
-- 3. Review whether project applications should expose project existence/details;
--    implement a safe public brief view or backend matching workflow if needed.
-- 4. Add server-side notification delivery and rate limits.
-- 5. Add a separate public expert directory view with explicit safe fields and opt-in.
