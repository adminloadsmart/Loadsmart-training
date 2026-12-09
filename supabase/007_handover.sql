-- 007 Let the current owner reassign a load or hand it to the next team.
drop policy if exists loads_update on public.loads;
create policy loads_update on public.loads for update to authenticated
  using (
       is_super_admin()
    or (my_team() = 'placement' and placement_owner = auth.uid())
    or (my_team() = 'tracking'  and tracking_owner  = auth.uid())
    or (my_team() = 'ap'        and ap_owner        = auth.uid())
    or (my_team() = 'approval'  and created_by      = auth.uid() and stage = 'posted')
  )
  with check (me_active());
