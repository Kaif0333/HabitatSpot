-- =============================================================================
-- Migration 001 · the takedown chain, and the two tables nobody may rewrite
-- =============================================================================
-- Plain English: the takedown log is a chain. Every entry carries a fingerprint
-- of the entry before it, so if somebody took an entry out or quietly changed
-- one, every later fingerprint would stop matching and the gap would show.
--
-- This file proves four things:
--   1. the chain is built by the database, not by whoever is writing
--   2. a caller cannot supply their own fingerprints
--   3. changing or removing an entry is refused outright — even for the owner
--      of the database, which is the only account the rules do not bind
--   4. the same is true of the audit log
--
-- Run with:  npx supabase test db      (from the repository root)

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_temp;

select no_plan();


-- Three orders, one after another ---------------------------------------------
-- Written as three separate statements because that is how orders really
-- arrive: one at a time, each one linking to the one before it.

insert into public.takedown_log
  (sender, sender_domain, domain_verified, action, target_type, target_id, order_reference)
values ('First court', 'courts.example', true, 'hide', 'listing',
        '10000000-0000-0000-0000-000000000001', 'ORDER-1');

insert into public.takedown_log
  (sender, sender_domain, domain_verified, action, target_type, target_id, order_reference)
values ('Second court', 'courts.example', true, 'hide', 'account',
        '10000000-0000-0000-0000-000000000002', 'ORDER-2');

insert into public.takedown_log
  (sender, sender_domain, domain_verified, action, target_type, target_id, order_reference)
values ('First court', 'courts.example', true, 'restore', 'listing',
        '10000000-0000-0000-0000-000000000001', 'ORDER-3');


select is(
  (select previous_hash from public.takedown_log order by seq limit 1),
  null::text,
  'the first entry in the chain points at nothing, because nothing came before it'
);

select is(
  (select count(*)::int from public.takedown_log where row_hash is null),
  0,
  'every entry has a fingerprint of its own'
);

select is_empty(
  $$ select later.seq
       from public.takedown_log later
       join public.takedown_log earlier on earlier.seq = later.seq - 1
      where later.previous_hash is distinct from earlier.row_hash $$,
  'every entry points at the fingerprint of the entry before it'
);

select is(
  (select count(distinct row_hash)::int from public.takedown_log),
  3,
  'no two entries share a fingerprint'
);


-- The fingerprints can be worked out again by anybody holding the log ----------
-- This is what makes the chain worth having: it can be checked, not just
-- trusted.

select is_empty(
  $$ select t.seq
       from public.takedown_log t
      where t.row_hash <> private.takedown_row_hash(
              t.previous_hash, t.seq, t.id, t.sender, t.sender_domain,
              t.domain_verified, t.order_reference, t.action, t.target_type,
              t.target_id, t.restore_note, t.created_at, t.created_by) $$,
  'every fingerprint can be worked out again from the entry it belongs to'
);

-- ...and a single altered word produces a different fingerprint, which is the
-- whole reason the chain detects interference.
select isnt(
  (select private.takedown_row_hash(
            t.previous_hash, t.seq, t.id, 'A different sender', t.sender_domain,
            t.domain_verified, t.order_reference, t.action, t.target_type,
            t.target_id, t.restore_note, t.created_at, t.created_by)
     from public.takedown_log t order by t.seq limit 1),
  (select row_hash from public.takedown_log order by seq limit 1),
  'changing one word in an entry changes its fingerprint'
);


-- A caller cannot choose their own place in the chain --------------------------

insert into public.takedown_log
  (sender, sender_domain, action, target_type, target_id, previous_hash, row_hash)
values
  ('A hopeful sender', 'nowhere.example', 'hide', 'listing',
   '10000000-0000-0000-0000-000000000004',
   repeat('0', 64), repeat('f', 64));

select isnt(
  (select row_hash from public.takedown_log order by seq desc limit 1),
  repeat('f', 64),
  'a fingerprint sent by the writer is thrown away and worked out properly'
);

select is(
  (select previous_hash from public.takedown_log order by seq desc limit 1),
  (select row_hash from public.takedown_log order by seq desc offset 1 limit 1),
  'the entry still links to the one that really came before it'
);


-- Changing or removing an entry is refused, for everybody ----------------------
-- These run as the owner of the database — the one account the row rules do
-- not bind — so this is the strongest form of the promise.

select throws_ok(
  $$ update public.takedown_log set restore_note = 'never mind'
     where seq = (select min(seq) from public.takedown_log) $$,
  '42501'::char(5),
  null,
  'a takedown entry cannot be changed, even by the owner of the database'
);

select throws_ok(
  $$ delete from public.takedown_log
     where seq = (select min(seq) from public.takedown_log) $$,
  '42501'::char(5),
  null,
  'a takedown entry cannot be removed, even by the owner of the database'
);

insert into public.audit_log (actor_type, action, target_type, target_id)
values ('admin', 'listing.hidden', 'listing', '10000000-0000-0000-0000-000000000001');

select throws_ok(
  $$ update public.audit_log set reason = 'a better story' $$,
  '42501'::char(5),
  null,
  'an audit entry cannot be changed, even by the owner of the database'
);

select throws_ok(
  $$ delete from public.audit_log $$,
  '42501'::char(5),
  null,
  'an audit entry cannot be removed, even by the owner of the database'
);


-- The chain cannot fork ---------------------------------------------------------
-- Two entries claiming the same place would be two versions of history. The
-- database refuses the second outright rather than quietly keeping both.

-- The trigger normally makes a fork impossible on its own, so it is switched
-- off for these two checks. That is the point: if the trigger were ever
-- removed, worked around, or beaten by two orders arriving at the same instant,
-- the table itself would still refuse to hold two versions of history.

alter table public.takedown_log disable trigger takedown_log_chain;

select throws_ok(
  $$ insert into public.takedown_log (sender, sender_domain, action, target_type,
                                      target_id, previous_hash, row_hash)
     select 'A second story', 'nowhere.example', 'hide', 'listing',
            '10000000-0000-0000-0000-000000000005', t.previous_hash, repeat('a', 64)
       from public.takedown_log t order by t.seq offset 1 limit 1 $$,
  '23505'::char(5),
  null,
  'two entries cannot point at the same place in the chain'
);

select throws_ok(
  $$ insert into public.takedown_log (sender, sender_domain, action, target_type,
                                      target_id, previous_hash, row_hash)
     values ('A second beginning', 'nowhere.example', 'hide', 'listing',
             '10000000-0000-0000-0000-000000000006', null, repeat('b', 64)) $$,
  '23505'::char(5),
  null,
  'only the very first entry may point at nothing'
);

alter table public.takedown_log enable trigger takedown_log_chain;


-- Adding is always allowed. A record you cannot add to is not a record either.

select lives_ok(
  $$ insert into public.audit_log (actor_type, rule, action, target_type, target_id, reason)
     values ('rule', 'auto_hide', 'listing.hidden', 'listing',
             '10000000-0000-0000-0000-000000000009', 'Weighted score reached 3') $$,
  'a new audit entry can always be added'
);


select * from finish();

rollback;
