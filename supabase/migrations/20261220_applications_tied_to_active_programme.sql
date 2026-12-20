alter table public.applications add column if not exists programme_id uuid references public.programmes(id) on delete set null;

update public.applications
set programme_id = coalesce(
  (select id from public.programmes where is_published limit 1),
  (select id from public.programmes order by created_at limit 1))
where programme_id is null;

drop index if exists public.applications_one_per_user;
create unique index if not exists applications_one_per_user_programme
  on public.applications (user_id, programme_id)
  where user_id is not null and programme_id is not null;

create or replace function public.applications_set_programme()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v_prog uuid;
begin
  if public.is_staff() then raise exception 'Admin accounts cannot apply for a programme'; end if;
  select id into v_prog from public.programmes where is_published limit 1;
  if v_prog is null then raise exception 'Applications are currently closed. No programme is open for applications.'; end if;
  new.programme_id := v_prog;
  return new;
end $$;

drop trigger if exists applications_set_programme on public.applications;
create trigger applications_set_programme before insert on public.applications
  for each row execute function public.applications_set_programme();

create or replace function public.open_programme()
returns table(id uuid, title text, description text)
language sql stable security definer set search_path to 'public' as $$
  select p.id, p.title, p.description from public.programmes p where p.is_published limit 1
$$;
grant execute on function public.open_programme() to anon, authenticated;

drop function if exists public.my_application();
create function public.my_application()
returns table(id uuid, status application_status, created_at timestamptz, programme_id uuid)
language sql stable security definer set search_path to 'public' as $$
  select a.id, a.status, a.created_at, a.programme_id
  from public.applications a
  where a.user_id = auth.uid()
    and a.programme_id = (select p.id from public.programmes p where p.is_published limit 1)
  order by a.created_at desc
  limit 1
$$;
revoke all on function public.my_application() from public, anon;
grant execute on function public.my_application() to authenticated;
