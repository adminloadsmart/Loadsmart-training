-- 003 Allow an email address as the username (e.g. umar@loadsmart.in) as well as short names.
alter table public.profiles drop constraint if exists profiles_username_check;
alter table public.profiles add constraint profiles_username_check
  check (length(username) <= 80 and username ~ '^([a-z0-9._-]{3,30}|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})$');
