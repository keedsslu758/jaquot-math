-- Keep ordinary round limits and apply the same account and entitlement policies.
alter table public.practice_events add column mastery_topic text;
do $$
declare original text;
begin
 select pg_get_expr(conbin,conrelid) into strict original from pg_constraint
 where conrelid='public.practice_events'::regclass and conname='practice_events_check';
 alter table public.practice_events drop constraint practice_events_check;
 execute 'alter table public.practice_events add constraint practice_events_check check (
 (mastery_topic is null and ('||original||')) or
 (mastery_topic is not null and kind=''round'' and grade is not null and strand is not null
 and grade in (''K'',''1'',''2'',''3'',''4'',''5'',''6'') and strand in (''NS'',''UM'',''GT'',''DH'')
 and mastery_topic like grade||''.''||strand||''.%'' and length(mastery_topic) between 8 and 100
 and out_of is not null and out_of=20 and score is not null and score between 0 and 20))';
end $$;
