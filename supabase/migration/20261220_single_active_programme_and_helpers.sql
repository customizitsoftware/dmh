create unique index if not exists one_active_programme on public.programmes ((true)) where is_published;

create or replace function public.activate_programme(p_programme uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_staff() then raise exception 'Only staff can activate a programme'; end if;
  update public.programmes set is_published = false where is_published and id <> p_programme;
  update public.programmes set is_published = true where id = p_programme;
end $$;

create or replace function public.approve_application(p_application uuid, p_programme uuid default null)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_user uuid;
begin
  if not public.is_staff() then raise exception 'Only staff can approve applications'; end if;
  update public.applications set status = 'approved', reviewed_at = now()
    where id = p_application returning user_id into v_user;
  if p_programme is not null and v_user is not null then
    insert into public.enrollments (user_id, programme_id, status)
    values (v_user, p_programme, 'active')
    on conflict (user_id, programme_id) do update set status = 'active';
  end if;
end $$;

create or replace function public.server_time()
returns timestamptz language sql stable security definer set search_path to 'public' as $$ select now() $$;

revoke all on function public.activate_programme(uuid) from public, anon;
revoke all on function public.approve_application(uuid, uuid) from public, anon;
grant execute on function public.activate_programme(uuid) to authenticated;
grant execute on function public.approve_application(uuid, uuid) to authenticated;
grant execute on function public.server_time() to authenticated;
