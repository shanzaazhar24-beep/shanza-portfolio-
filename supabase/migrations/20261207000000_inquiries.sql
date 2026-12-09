-- =============================================================================
-- Portfolio backend: "Start a Project" inquiries + admin access
-- Apply once: Supabase Dashboard → SQL Editor → paste → Run
--         or: supabase db push   (Supabase CLI, linked project)
-- Column names match the form payload in assets/js/inquiry-form.js (data()).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Inquiries
-- ---------------------------------------------------------------------------
create table if not exists public.inquiries (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  name              text not null check (char_length(name) between 2 and 100),
  email             text not null check (char_length(email) <= 254 and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  phone             text check (char_length(phone) <= 30),
  company           text check (char_length(company) <= 120),
  project_type      text not null check (char_length(project_type) between 1 and 60),
  description       text not null check (char_length(description) between 10 and 5000),
  features          text check (char_length(features) <= 5000),
  existing_url      text check (char_length(existing_url) <= 500),
  budget            text not null check (char_length(budget) between 1 and 60),
  completion_date   date,
  flexible_timeline boolean not null default false,
  status            text not null default 'new' check (status in ('new', 'pending', 'completed', 'archived')),
  admin_notes       text check (char_length(admin_notes) <= 5000),
  constraint inquiries_timeline_given check (completion_date is not null or flexible_timeline)
);

create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);
create index if not exists inquiries_status_idx on public.inquiries (status);

comment on table public.inquiries is 'Project inquiries from the portfolio "Start a Project" form.';

-- ---------------------------------------------------------------------------
-- Admins: a user is an admin if their auth user id is listed here.
-- Add yourself after creating your login (see supabase/README.md).
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- is_admin(): security definer so policies can check admin_users without
-- exposing that table; search_path pinned for safety.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.inquiries   enable row level security;
alter table public.admin_users enable row level security;

-- Visitors (anon) may only INSERT new inquiries — never read, change or delete.
-- The form sends "Prefer: return=minimal", so no SELECT permission is needed.
drop policy if exists "Visitors can submit inquiries" on public.inquiries;
create policy "Visitors can submit inquiries"
  on public.inquiries for insert
  to anon, authenticated
  with check (status = 'new' and admin_notes is null);

drop policy if exists "Admins can read inquiries" on public.inquiries;
create policy "Admins can read inquiries"
  on public.inquiries for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins can update inquiries" on public.inquiries;
create policy "Admins can update inquiries"
  on public.inquiries for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete inquiries" on public.inquiries;
create policy "Admins can delete inquiries"
  on public.inquiries for delete
  to authenticated
  using ((select public.is_admin()));

-- A signed-in user can see only their own admin row (the dashboard uses this
-- to check access). Admins are added from the SQL editor, never from the site.
drop policy if exists "Users can see their own admin row" on public.admin_users;
create policy "Users can see their own admin row"
  on public.admin_users for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Table privileges (RLS above still applies on top of these)
-- ---------------------------------------------------------------------------
revoke all on public.inquiries   from anon, authenticated;
revoke all on public.admin_users from anon, authenticated;
grant insert (name, email, phone, company, project_type, description, features,
              existing_url, budget, completion_date, flexible_timeline)
  on public.inquiries to anon, authenticated;
grant select, update (status, admin_notes), delete on public.inquiries to authenticated;
grant select on public.admin_users to authenticated;
