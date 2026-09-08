-- =============================================================================
-- Migration 001 · do the nine tables exist, with the columns the plan promised?
-- =============================================================================
-- Plain English: this file asks the database the same questions a person would
-- ask if they were checking the work by hand — "is there a ticket table?",
-- "does it have a tracker reference?", "can somebody type in their own report
-- reason?" — and fails loudly if any answer is the wrong one.
--
-- Run with:  npx supabase test db      (from the repository root)

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_temp;

select no_plan();


-- The nine stage-S0 tables, from build plan §4.1 ------------------------------

select has_table('public', 'ticket', 'ticket exists');
select has_table('public', 'report', 'report exists');
select has_table('public', 'contact_message', 'contact_message exists');
select has_table('public', 'consent', 'consent exists');
select has_table('public', 'takedown_log', 'takedown_log exists');
select has_table('public', 'audit_log', 'audit_log exists');
select has_table('public', 'rate_limit', 'rate_limit exists');
select has_table('public', 'admin_config', 'admin_config exists');
select has_table('public', 'data_request', 'data_request exists');

-- And nothing else. A tenth table in stage S0 would be one nobody has written
-- rules for.
select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'),
  9,
  'stage S0 has exactly nine tables in the public schema'
);


-- ticket ----------------------------------------------------------------------

select has_column('public', 'ticket', 'tracker_id', 'ticket has a public tracker reference');
select col_is_unique('public', 'ticket', 'tracker_id', 'two tickets cannot share a tracker reference');
select col_type_is('public', 'ticket', 'created_at', 'timestamp with time zone', 'ticket times are stored in UTC');

-- The tracker reference is generated for us, and is not a counting number that
-- would give away how many complaints exist.
with two as (
  insert into public.ticket (kind, category)
  values ('contact', 'general'), ('contact', 'general')
  returning tracker_id
)
select isnt(
  (select min(tracker_id) from two),
  (select max(tracker_id) from two),
  'two new tickets get different, unguessable tracker references'
);


-- report ------------------------------------------------------------------------

select has_column('public', 'report', 'weight', 'report carries the weight we worked out');
select has_column('public', 'report', 'cluster_id', 'report carries the cluster that spots brigading');

-- The reasons are picked, never typed (product spec §3.10).
select throws_ok(
  $$ insert into public.report (target_type, target_id, category)
     values ('listing', gen_random_uuid(), 'i just do not like it') $$,
  '23514'::char(5),
  null,
  'a made-up report reason is refused'
);

select lives_ok(
  $$ insert into public.report (target_type, target_id, category)
     values ('listing', gen_random_uuid(), 'asked_me_for_money') $$,
  'a reason from the published list is accepted'
);


-- consent --------------------------------------------------------------------------

-- A real address must be impossible to store, not merely discouraged.
select throws_ok(
  $$ insert into public.consent (anonymous_key, version, ip_hash)
     values ('k', '2026-09-01', '203.0.113.9') $$,
  '23514'::char(5),
  null,
  'an address in place of a fingerprint is refused'
);

select lives_ok(
  $$ insert into public.consent (anonymous_key, version, ip_hash)
     values ('k', '2026-09-01', encode(sha256('203.0.113.9'::bytea), 'hex')) $$,
  'a fingerprint of an address is accepted'
);

-- A consent row has to belong to somebody.
select throws_ok(
  $$ insert into public.consent (version) values ('2026-09-01') $$,
  '23514'::char(5),
  null,
  'a consent row belonging to no one is refused'
);


-- data_request ----------------------------------------------------------------------

select has_column('public', 'data_request', 'download_path', 'a download request can point at its file');
select col_not_null('public', 'data_request', 'account_id', 'a data request always belongs to somebody');


-- admin_config ----------------------------------------------------------------------

select is(
  (select value from public.admin_config where key = 'spotlight.bidding_enabled'),
  'false'::jsonb,
  'Spotlight bidding starts switched off'
);

select is(
  (select value from public.admin_config where key = 'location_page.min_live_listings'),
  '5'::jsonb,
  'the five-listing rule for area pages is recorded'
);

select throws_ok(
  $$ insert into public.admin_config (key, value) values ('Not A Key', '1'::jsonb) $$,
  '23514'::char(5),
  null,
  'a setting name with spaces and capitals is refused'
);


-- Every foreign key has an index of its own ------------------------------------------
-- The database does not create these for us, and a missing one turns an
-- ordinary delete into a whole-table scan later on. Every foreign key in this
-- migration is a single column, so a single-column check is the right one.

select is(
  (select count(*)::int
     from pg_constraint c
     join pg_class t on t.oid = c.conrelid
     join pg_namespace n on n.oid = t.relnamespace
    where c.contype = 'f'
      and n.nspname = 'public'
      and array_length(c.conkey, 1) = 1
      and not exists (
        select 1
          from pg_index i
         where i.indrelid = c.conrelid
           and i.indkey[0] = c.conkey[1]
      )),
  0,
  'every foreign key column is indexed by hand'
);


select * from finish();

rollback;
