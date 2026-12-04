-- Safer launch defaults for the public directory and project workflow.
-- Existing sample records remain private until an expert opts in.

alter table public.profiles
  add column if not exists public_listing boolean not null default false;

create or replace view public.expert_directory
with (security_barrier = true)
as
  select id, full_name, headline, bio, skills, availability
  from public.profiles
  where role = 'expert'
    and public_listing = true
    and availability in ('available', 'not_specified');

grant select on public.expert_directory to anon, authenticated;

-- Never allow a client to set a forged owner, workflow status, or assignment
-- when creating a project. The authenticated identity is always authoritative.
create or replace function public.prepare_project_insert()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.client_id := (select auth.uid());
  new.status := 'submitted';
  new.assigned_expert_id := null;
  return new;
end;
$$;

drop trigger if exists projects_prepare_insert on public.projects;
create trigger projects_prepare_insert
before insert on public.projects
for each row execute function public.prepare_project_insert();

-- Client accounts may submit and read their own requests. Only an administrator
-- can change status or assignment until a reviewed workflow is implemented.
drop policy if exists "projects_update_client_or_admin" on public.projects;
create policy "projects_update_admin_only" on public.projects
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke update on public.projects from authenticated;
grant update on public.projects to authenticated;
