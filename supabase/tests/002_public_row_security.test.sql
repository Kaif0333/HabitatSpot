-- =============================================================================
-- Migration 001 · the "no open table" test, and who can actually see what
-- =============================================================================
-- Plain English: the database is supposed to refuse everything by default and
-- then allow back only the narrowest thing each person needs. This file proves
-- it, three ways:
--
--   1. no table in the public schema has row security switched off
--   2. a signed-out visitor is refused by all nine tables
--   3. a signed-in person sees their own rows and nobody else's, and the
--      administrator-only tables stay shut to them
--
-- How the role switching works: every check that has to pretend to be somebody
-- else runs inside the little helper below, which switches role, runs one
-- statement, puts the role back, and reports either the number of rows or the
-- error code. The test assertions themselves always run as the owner, because
-- pgTAP keeps its own bookkeeping in this session and a switched role cannot
-- reach it.
--
-- Run with:  npx supabase test db      (from the repository root)

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_temp;

select no_plan();


-- The helper ------------------------------------------------------------------

create function pg_temp.as_role(p_role text, p_claims text, p_sql text)
returns text
language plpgsql
as $fn$
declare
  v_result text;
begin
  perform set_config('request.jwt.claims', coalesce(p_claims, ''), true);
  execute format('set local role %I', p_role);
  begin
    execute p_sql into v_result;
    v_result := coalesce(v_result, 'null');
  exception when others then
    v_result := sqlstate;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return v_result;
end;
$fn$;

-- Two pretend people and one pretend administrator.
create function pg_temp.claims(p_user uuid, p_admin boolean)
returns text
language sql
as $fn$
  select json_build_object(
    'sub', p_user::text,
    'role', 'authenticated',
    'app_metadata', case when p_admin then '{"role":"admin"}'::json else '{}'::json end
  )::text;
$fn$;


-- 1 · No open table ------------------------------------------------------------
-- This is the check the build plan calls "a test in the pipeline lists every
-- table and fails the build if any one has security switched off".

select is_empty(
  $$ select c.relname::text
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relkind = 'r'
        and not c.relrowsecurity $$,
  'no open table: every table in the public schema has row security switched on'
);


-- The same question, asked the way the build pipeline asks it.
select is_empty(
  $$ select table_name
       from public.security_row_security_report()
      where not row_security_enabled $$,
  'the report the pipeline reads agrees: nothing is left open'
);

select is(
  (select count(*)::int from public.security_row_security_report()),
  9,
  'the report covers all nine tables'
);

-- The report is for the pipeline, not for visitors.
select ok(
  not has_function_privilege('anon', 'public.security_row_security_report()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.security_row_security_report()', 'EXECUTE')
  and has_function_privilege('service_role', 'public.security_row_security_report()', 'EXECUTE'),
  'only the server''s own key may read the report'
);


-- 2 · The audit log can never be changed or removed ----------------------------

select is(
  (select count(*)::int
     from pg_policies
    where schemaname = 'public'
      and tablename = 'audit_log'
      and cmd in ('UPDATE', 'DELETE', 'ALL')),
  0,
  'audit_log has no update or delete rule for anybody, administrators included'
);

select is(
  (select count(*)::int
     from pg_policies
    where schemaname = 'public'
      and tablename = 'takedown_log'
      and cmd in ('UPDATE', 'DELETE', 'ALL')),
  0,
  'takedown_log has no update or delete rule for anybody either'
);

select is(
  (select count(*)::int
     from pg_policies
    where schemaname = 'public'
      and tablename = 'rate_limit'),
  0,
  'rate_limit has no rules at all — the only door is consume_token()'
);

-- Belt as well as braces: nobody is even allowed to reach those two tables to
-- try, whatever the rules might say.
select ok(
  not has_table_privilege('authenticated', 'public.audit_log', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.audit_log', 'DELETE'),
  'a signed-in account is not permitted to change or remove an audit entry'
);

select ok(
  not has_table_privilege('authenticated', 'public.takedown_log', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.takedown_log', 'DELETE')
  and not has_table_privilege('authenticated', 'public.takedown_log', 'INSERT'),
  'a signed-in account cannot add to, change or remove the takedown log'
);


-- 3 · A signed-out visitor is refused everywhere --------------------------------
-- 42501 is the database's code for "you are not permitted to do that".

select is(pg_temp.as_role('anon', null, 'select count(*) from public.ticket'),
          '42501', 'a signed-out visitor cannot read tickets');
select is(pg_temp.as_role('anon', null, 'select count(*) from public.report'),
          '42501', 'a signed-out visitor cannot read reports');
select is(pg_temp.as_role('anon', null, 'select count(*) from public.contact_message'),
          '42501', 'a signed-out visitor cannot read contact messages');
select is(pg_temp.as_role('anon', null, 'select count(*) from public.consent'),
          '42501', 'a signed-out visitor cannot read consent records');
select is(pg_temp.as_role('anon', null, 'select count(*) from public.takedown_log'),
          '42501', 'a signed-out visitor cannot read the takedown log');
select is(pg_temp.as_role('anon', null, 'select count(*) from public.audit_log'),
          '42501', 'a signed-out visitor cannot read the audit log');
select is(pg_temp.as_role('anon', null, 'select count(*) from public.rate_limit'),
          '42501', 'a signed-out visitor cannot read the rate limiter');
select is(pg_temp.as_role('anon', null, 'select count(*) from public.admin_config'),
          '42501', 'a signed-out visitor cannot read the settings');
select is(pg_temp.as_role('anon', null, 'select count(*) from public.data_request'),
          '42501', 'a signed-out visitor cannot read data requests');

select is(
  pg_temp.as_role('anon', null,
    $$ with w as (insert into public.consent (anonymous_key, version)
                  values ('k', '2026-09-01') returning 1)
       select count(*) from w $$),
  '42501',
  'nothing at all is stored for a signed-out visitor'
);


-- 4 · A signed-in person sees their own rows, and only their own ----------------

insert into auth.users (id, email)
values
  ('11111111-1111-1111-1111-111111111111', 'one@habitatspot.test'),
  ('22222222-2222-2222-2222-222222222222', 'two@habitatspot.test'),
  ('33333333-3333-3333-3333-333333333333', 'admin@habitatspot.test');

insert into public.ticket (id, kind, category, raised_by, subject)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'contact', 'general',
   '11111111-1111-1111-1111-111111111111', 'A question from person one'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'report', 'listing',
   '22222222-2222-2222-2222-222222222222', 'A report from person two'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'grievance', 'general',
   null, 'A grievance from somebody signed out');

insert into public.contact_message (ticket_id, name, email, subject, body)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'Person One',
        'one@habitatspot.test', 'A question', 'Is this a real place?');

insert into public.report (target_type, target_id, reporter_id, category)
values ('listing', gen_random_uuid(), '11111111-1111-1111-1111-111111111111',
        'already_rented_or_sold');

insert into public.consent (account_id, version, choices)
values ('11111111-1111-1111-1111-111111111111', '2026-09-01',
        '{"analytics": false}'::jsonb);

insert into public.data_request (account_id, kind)
values ('11111111-1111-1111-1111-111111111111', 'download');

insert into public.audit_log (actor_type, action, target_type, target_id, reason)
values ('system', 'ticket.created', 'ticket',
        'aaaaaaaa-0000-0000-0000-000000000001', 'The contact form was used');

insert into public.takedown_log
  (sender, sender_domain, domain_verified, action, target_type, target_id)
values ('A court', 'courts.example', true, 'hide', 'listing', gen_random_uuid());


select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    'select count(*) from public.ticket'),
  '1',
  'a signed-in person sees the one ticket they raised, and no others'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('22222222-2222-2222-2222-222222222222', false),
    'select count(*) from public.contact_message'),
  '0',
  'somebody else''s contact message is invisible'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    'select count(*) from public.contact_message'),
  '1',
  'the person whose ticket it is can read their own contact message'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('22222222-2222-2222-2222-222222222222', false),
    'select count(*) from public.consent'),
  '0',
  'somebody else''s consent record is invisible'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('22222222-2222-2222-2222-222222222222', false),
    'select count(*) from public.data_request'),
  '0',
  'somebody else''s data request is invisible'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    'select count(*) from public.audit_log'),
  '0',
  'an ordinary account sees nothing in the audit log'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    'select count(*) from public.takedown_log'),
  '0',
  'an ordinary account sees nothing in the takedown log'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    'select count(*) from public.admin_config'),
  '0',
  'an ordinary account sees none of the settings'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    'select count(*) from public.rate_limit'),
  '42501',
  'not even a signed-in account may reach the rate limiter'
);


-- 5 · Fields the server owns cannot be sent by a browser ------------------------

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    $$ with w as (
         insert into public.data_request (account_id, kind, status, download_path)
         values ('11111111-1111-1111-1111-111111111111', 'download',
                 'completed', 'private-uploads/anything')
         returning 1)
       select count(*) from w $$),
  '42501',
  'a browser that marks its own request finished is refused, not ignored'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    $$ with w as (
         insert into public.data_request (account_id, kind)
         values ('22222222-2222-2222-2222-222222222222', 'delete')
         returning 1)
       select count(*) from w $$),
  '42501',
  'a request cannot be filed in somebody else''s name'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('11111111-1111-1111-1111-111111111111', false),
    $$ with w as (
         insert into public.data_request (account_id, kind)
         values ('11111111-1111-1111-1111-111111111111', 'download')
         returning 1)
       select count(*) from w $$),
  '1',
  'a person may file their own request'
);


-- 6 · The administrator, who sees everything and still cannot rewrite history ---

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('33333333-3333-3333-3333-333333333333', true),
    'select count(*) from public.ticket'),
  '3',
  'an administrator sees every ticket, including the one raised signed out'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('33333333-3333-3333-3333-333333333333', true),
    'select count(*) from public.audit_log'),
  '1',
  'an administrator can read the audit log'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('33333333-3333-3333-3333-333333333333', true),
    'select count(*) from public.takedown_log'),
  '1',
  'an administrator can read the takedown log'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('33333333-3333-3333-3333-333333333333', true),
    $$ with w as (update public.audit_log set reason = 'a better story' returning 1)
       select count(*) from w $$),
  '42501',
  'an administrator cannot rewrite an audit entry'
);

select is(
  pg_temp.as_role('authenticated',
    pg_temp.claims('33333333-3333-3333-3333-333333333333', true),
    $$ with w as (delete from public.audit_log returning 1) select count(*) from w $$),
  '42501',
  'an administrator cannot remove an audit entry'
);

-- The admin flag is read from app_metadata, which only our own server writes.
-- The part a person can edit about themselves must count for nothing.
select is(
  pg_temp.as_role('authenticated',
    json_build_object(
      'sub', '11111111-1111-1111-1111-111111111111',
      'role', 'authenticated',
      'app_metadata', '{}'::json,
      'user_metadata', '{"role":"admin"}'::json
    )::text,
    'select count(*) from public.audit_log'),
  '0',
  'writing "role: admin" into your own profile makes you nothing of the sort'
);


select * from finish();

rollback;
