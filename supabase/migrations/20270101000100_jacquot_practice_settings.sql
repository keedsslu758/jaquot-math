create table public.jacquot_settings (
 id boolean primary key default true check(id),
 notice text not null default '' check(length(notice)<=240),
 maintenance boolean not null default false,
 pilot boolean not null default true
);
alter table public.jacquot_settings enable row level security;
revoke all on public.jacquot_settings from public,anon,authenticated;
grant select on public.jacquot_settings to authenticated;
grant select,update on public.jacquot_settings to service_role;
create policy read_settings on public.jacquot_settings for select to authenticated using(true);
insert into public.jacquot_settings default values;
create policy practice_availability on public.practice_events as restrictive for insert to authenticated with check (
 exists(select from public.jacquot_settings where not maintenance and
 (pilot or exists(select from public.access_entitlements where user_id=(select auth.uid()) and not revoked and expires_at>now())))
);
