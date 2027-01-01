alter table public.access_entitlements
 add column revoked_at timestamptz,
 add column archive_after timestamptz,
 add column deletion_started timestamptz;
-- Legacy revocations have no reliable event date.
update public.access_entitlements set archive_after=now()+interval '30 days' where revoked;
create function public.jm_revocation_dates() returns trigger language plpgsql set search_path='' as $$
begin
 if new.revoked then
  if tg_op='INSERT' or not old.revoked then
   new.revoked_at:=now();
   new.archive_after:=now()+interval '30 days';
  end if;
 else
  if tg_op='UPDATE' and old.deletion_started>now()-interval '5 minutes' then
   raise exception 'Deletion in progress';
  end if;
  new.revoked_at:=null;
  new.archive_after:=null;
  new.deletion_started:=null;
 end if;
 return new;
end $$;
revoke all on function public.jm_revocation_dates() from public, anon, authenticated;
create trigger jm_revocation_dates before insert or update on public.access_entitlements
 for each row execute function public.jm_revocation_dates();

create table public.jm_registration_blocks(
 email text primary key check(email=lower(btrim(email)) and email<>'keedsslu@gmail.com'),
 created_at timestamptz not null default now()
);
alter table public.jm_registration_blocks enable row level security;
revoke all on public.jm_registration_blocks from public,anon,authenticated;
grant select,insert,delete on public.jm_registration_blocks to service_role;
create function public.jm_check_registration() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and new.email is not distinct from old.email then return new; end if;
 if exists(select 1 from public.jm_registration_blocks where email=lower(btrim(new.email))) then
  raise exception 'Registration unavailable';
 end if;
 return new;
end $$;
revoke all on function public.jm_check_registration() from public,anon,authenticated;
create trigger jm_check_registration before insert or update of email on auth.users
 for each row execute function public.jm_check_registration();
