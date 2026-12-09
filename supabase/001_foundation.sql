-- Loadsmart Admin Console · Training environment
-- 001 Foundation: users, loads, activity, approvals, onboarding, masters, access rules.
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to re-run: it drops and recreates only the objects it owns.

-- ───────────────────────── Users ─────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text not null unique check (length(username) <= 80 and username ~ '^([a-z0-9._-]{3,30}|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})$'),
  full_name   text not null check (length(trim(full_name)) between 2 and 80),
  role        text not null check (role in ('super_admin','member')),
  team        text check (team in ('approval','placement','tracking','ap','ar')),
  active      boolean not null default true,
  created_by  uuid references public.profiles(id),
  created_at  timestamptz not null default now(),
  constraint member_has_team check (role = 'super_admin' or team is not null)
);

-- Helpers used by every access rule. security definer so they can read profiles under RLS.
create or replace function public.me_active() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select active from profiles where id = auth.uid()), false)
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' and active from profiles where id = auth.uid()), false)
$$;

create or replace function public.my_team() returns text
language sql stable security definer set search_path = public as $$
  select team from profiles where id = auth.uid() and active
$$;

-- ───────────────────────── Loads ─────────────────────────
create sequence if not exists public.load_seq start 1001;

create table if not exists public.loads (
  id              uuid primary key default gen_random_uuid(),
  load_ref        text not null unique default ('LS-' || nextval('public.load_seq')),
  stage           text not null default 'posted',
  team            text not null default 'placement'   -- team that holds the load now
                  check (team in ('approval','placement','tracking','ap','ar','closed')),
  shipper_name    text,
  lane            text,
  placement_owner uuid references public.profiles(id),
  tracking_owner  uuid references public.profiles(id),
  ap_owner        uuid references public.profiles(id),
  data            jsonb not null default '{}'::jsonb,  -- the prototype's own load shape
  version         int not null default 1,
  created_by      uuid references public.profiles(id) default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists loads_team_idx on public.loads(team, stage);

create or replace function public.touch_load() returns trigger
language plpgsql as $$
begin
  new.version    := old.version + 1;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists loads_touch on public.loads;
create trigger loads_touch before update on public.loads
  for each row execute function public.touch_load();

-- First claim wins. Returns true if this user now owns the load for their team.
create or replace function public.claim_load(p_load uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare t text := my_team(); n int;
begin
  if t = 'placement' then
    update loads set placement_owner = auth.uid() where id = p_load and placement_owner is null;
  elsif t = 'tracking' then
    update loads set tracking_owner = auth.uid() where id = p_load and tracking_owner is null and team = 'tracking';
  elsif t = 'ap' then
    update loads set ap_owner = auth.uid() where id = p_load and ap_owner is null and team = 'ap';
  else
    return false;
  end if;
  get diagnostics n = row_count;
  if n = 1 then
    insert into activity(load_id, actor, kind, summary) values (p_load, auth.uid(), 'claim', 'Claimed by ' || (select full_name from profiles where id = auth.uid()));
  end if;
  return n = 1;
end $$;

-- ───────────────────────── Activity (append only) ─────────────────────────
create table if not exists public.activity (
  id         bigint generated always as identity primary key,
  load_id    uuid references public.loads(id) on delete cascade,
  actor      uuid references public.profiles(id) default auth.uid(),
  kind       text not null,              -- claim, stage, bid, call, approval, system ...
  summary    text not null,
  detail     jsonb not null default '{}'::jsonb,
  at         timestamptz not null default now()
);
create index if not exists activity_load_idx on public.activity(load_id, at desc);

-- ───────────────────────── Super Admin approvals inbox ─────────────────────────
create table if not exists public.approvals (
  id          uuid primary key default gen_random_uuid(),
  load_id     uuid references public.loads(id) on delete cascade,
  kind        text not null check (kind in ('advance','charge','balance','floor_price','other')),
  team        text not null,
  raised_by   uuid references public.profiles(id) default auth.uid(),
  amount      numeric,
  payload     jsonb not null default '{}'::jsonb,
  status      text not null default 'pending' check (status in ('pending','approved','rejected')),
  reason      text,
  decided_by  uuid references public.profiles(id),
  decided_at  timestamptz,
  created_at  timestamptz not null default now(),
  constraint reject_needs_reason check (status <> 'rejected' or length(coalesce(reason,'')) > 0)
);

-- ───────────────────────── Onboarding (Approval team's verification queue) ─────────────────────────
create table if not exists public.onboarding (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('shipper','broker','fleet_owner','driver')),
  name        text not null,
  data        jsonb not null default '{}'::jsonb,   -- documents and their per-document status
  status      text not null default 'pending' check (status in ('pending','verified','rejected','on_hold')),
  owner       uuid references public.profiles(id),
  decided_by  uuid references public.profiles(id),
  decided_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ───────────────────────── Masters (Super Admin) ─────────────────────────
create table if not exists public.masters (
  type        text not null,     -- shipper, broker, lane, truck_type, charge_type ...
  key         text not null,
  data        jsonb not null default '{}'::jsonb,
  active      boolean not null default true,
  updated_at  timestamptz not null default now(),
  primary key (type, key)
);

-- ───────────────────────── Access rules ─────────────────────────
alter table public.profiles   enable row level security;
alter table public.loads      enable row level security;
alter table public.activity   enable row level security;
alter table public.approvals  enable row level security;
alter table public.onboarding enable row level security;
alter table public.masters    enable row level security;

-- profiles: every active user can see the team list (for names, reassign lists).
-- Creating and changing users goes only through the server functions.
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (me_active());

-- loads
drop policy if exists loads_read on public.loads;
create policy loads_read on public.loads for select to authenticated
  using (me_active());

drop policy if exists loads_insert on public.loads;
create policy loads_insert on public.loads for insert to authenticated
  with check (is_super_admin() or my_team() = 'approval');

drop policy if exists loads_update on public.loads;
create policy loads_update on public.loads for update to authenticated
  using (
       is_super_admin()
    or (my_team() = 'placement' and placement_owner = auth.uid())
    or (my_team() = 'tracking'  and tracking_owner  = auth.uid())
    or (my_team() = 'ap'        and ap_owner        = auth.uid())
    or (my_team() = 'approval'  and created_by      = auth.uid() and stage = 'posted')
  );

drop policy if exists loads_delete on public.loads;
create policy loads_delete on public.loads for delete to authenticated
  using (is_super_admin());

-- activity: read by all staff, written by staff as themselves, never edited.
drop policy if exists activity_read on public.activity;
create policy activity_read on public.activity for select to authenticated using (me_active());
drop policy if exists activity_insert on public.activity;
create policy activity_insert on public.activity for insert to authenticated
  with check (me_active() and actor = auth.uid());

-- approvals: raiser and their team see their own; Super Admin sees and decides all.
drop policy if exists approvals_read on public.approvals;
create policy approvals_read on public.approvals for select to authenticated
  using (is_super_admin() or raised_by = auth.uid() or team = my_team());
drop policy if exists approvals_insert on public.approvals;
create policy approvals_insert on public.approvals for insert to authenticated
  with check (me_active() and raised_by = auth.uid() and status = 'pending');
drop policy if exists approvals_decide on public.approvals;
create policy approvals_decide on public.approvals for update to authenticated
  using (is_super_admin());

-- onboarding: Approval team and Super Admin.
drop policy if exists onboarding_all on public.onboarding;
create policy onboarding_all on public.onboarding for all to authenticated
  using (is_super_admin() or my_team() = 'approval')
  with check (is_super_admin() or my_team() = 'approval');

-- masters: everyone reads, Super Admin writes.
drop policy if exists masters_read on public.masters;
create policy masters_read on public.masters for select to authenticated using (me_active());
drop policy if exists masters_write on public.masters;
create policy masters_write on public.masters for all to authenticated
  using (is_super_admin()) with check (is_super_admin());

-- ───────────────────────── Live updates ─────────────────────────
do $$
declare t text;
begin
  foreach t in array array['loads','activity','approvals','onboarding'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
