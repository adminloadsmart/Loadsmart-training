-- 004 Super Admin console: richer team members, more teams, masters for everyone to read,
-- live updates on masters, and default settings. Safe to re-run.

-- Team members: the fields the Team Members screen shows.
alter table public.profiles add column if not exists employee_id   text;
alter table public.profiles add column if not exists mobile        text;
alter table public.profiles add column if not exists title         text default 'Team Member';  -- Admin, Team Member, Team Lead, ASM ...
alter table public.profiles add column if not exists reports_to    uuid references public.profiles(id);
alter table public.profiles add column if not exists works_on      text default 'Web';          -- Web, Mobile Web
alter table public.profiles add column if not exists last_active_at timestamptz;

-- All teams on the Team Members screen. Only some have a module today; the rest can log in.
alter table public.profiles drop constraint if exists profiles_team_check;
alter table public.profiles add constraint profiles_team_check
  check (team in ('approval','placement','tracking','ap','ar','cs','sales'));

-- Let each user stamp their own last-active time.
create or replace function public.touch_me() returns void
language sql security definer set search_path = public as $$
  update profiles set last_active_at = now() where id = auth.uid();
$$;

-- Masters: Super Admin writes everything; the Approval team also writes shippers, brokers and drivers
-- (they verify onboarded accounts); Placement adds drivers it meets on loads.
drop policy if exists masters_write on public.masters;
create policy masters_write on public.masters for all to authenticated
  using (
       is_super_admin()
    or (my_team() = 'approval'  and type in ('shipper','broker','driver'))
    or (my_team() = 'placement' and type = 'driver')
  )
  with check (
       is_super_admin()
    or (my_team() = 'approval'  and type in ('shipper','broker','driver'))
    or (my_team() = 'placement' and type = 'driver')
  );

alter table public.masters add column if not exists created_at timestamptz not null default now();
alter table public.masters add column if not exists updated_by uuid references public.profiles(id);

create or replace function public.touch_master() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists masters_touch on public.masters;
create trigger masters_touch before insert or update on public.masters
  for each row execute function public.touch_master();

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                 and schemaname = 'public' and tablename = 'masters') then
    execute 'alter publication supabase_realtime add table public.masters';
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                 and schemaname = 'public' and tablename = 'profiles') then
    execute 'alter publication supabase_realtime add table public.profiles';
  end if;
end $$;

grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;

-- Default settings (Super Admin → Settings). Only inserted once.
insert into public.masters (type, key, data) values ('settings', 'current', '{
  "version": 1,
  "central_margin_pct": 11.5,
  "floor_margin_pct": 4,
  "bidding_window_min": 120,
  "memo_expiry_min": 60,
  "memo_reminder_before_min": 20,
  "advance_cap_pct": 90,
  "pod_original_due_days": 15,
  "truck_types": ["Open · 9 T · 17 ft","Open · 9 T · 19 ft","Open · 16 T · 22 ft","Open · 21 T · 24 ft","Closed · 16 T · 22 ft","Closed · 21 T · 24 ft","Multi axle · 25 T · 32 ft","Trailer · 30 T · 40 ft"],
  "reason_codes": {
    "not_lowest_bid": ["Better rating and reliability","Truck reports earlier","Lowest broker did not confirm truck","Shipper prefers this carrier","Other"],
    "load_lost": ["Shipper cancelled","Rate not agreed","No truck available","Shipper gave load elsewhere","Other"],
    "move_load": ["Balancing workload","Member on leave","Shipper relationship","Other"],
    "truck_cancelled": ["Truck breakdown","Driver unavailable","Broker backed out","Documents failed","Other"],
    "blacklist": ["Backed out after accepting","Documents did not match","Repeated short payments","Left the load","Other"]
  }
}'::jsonb)
on conflict (type, key) do nothing;
