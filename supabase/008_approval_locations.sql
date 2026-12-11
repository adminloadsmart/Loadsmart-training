-- 008 Approval team: save new pickup and drop addresses (masters type 'location') while posting on behalf of a shipper.
-- Run once in the Supabase SQL editor. Re-running is safe.
drop policy if exists masters_write on public.masters;
create policy masters_write on public.masters for all to authenticated
  using (
       is_super_admin()
    or (my_team() = 'approval'  and type in ('shipper','broker','driver','location'))
    or (my_team() = 'placement' and type = 'driver')
  )
  with check (
       is_super_admin()
    or (my_team() = 'approval'  and type in ('shipper','broker','driver','location'))
    or (my_team() = 'placement' and type = 'driver')
  );
