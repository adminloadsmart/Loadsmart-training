-- 006 Payment Approvals: requests can also be on hold or paid.
alter table public.approvals drop constraint if exists approvals_status_check;
alter table public.approvals add constraint approvals_status_check check (status in ('pending','on_hold','approved','rejected','paid'));
