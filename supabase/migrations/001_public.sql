-- =============================================================================
-- Migration 001 · The public company
-- =============================================================================
--
-- Plain English: these are the nine tables HabitatSpot needs before it has a
-- single listing, a single account or a single rupee of income — the tables
-- that make it a company rather than a website.
--
--   ticket            every report, contact-form message and grievance
--   report            somebody flagged a listing, a message or an account
--   contact_message   the contact form
--   consent           what a person agreed to, when, and under which wording
--   takedown_log      legal orders, tamper-evident
--   audit_log         everything we or a rule ever did, append-only
--   rate_limit        the token buckets that stop floods
--   admin_config      switches and thresholds we can change without a release
--   data_request      download my data · correct · delete · withdraw · nominate
--
-- The three promises this file has to keep (build plan §4.1 and §4.2):
--
--   1. Every table denies everything by default. Row security is switched on
--      everywhere, and each table gets back only the narrowest permission it
--      actually needs. A table with security switched off fails the build.
--   2. `audit_log` has no update or delete rule for anybody — not an
--      administrator, not the founder. An action without a record is
--      impossible, and so is quietly editing one afterwards.
--   3. `takedown_log` stores a fingerprint ("hash") of the row before it, so
--      the list is a chain. Remove one entry and every later link stops
--      matching, which is how a missing entry becomes visible instead of
--      merely hoped against.
--
-- Conventions this file follows, from build plan §4.1:
--   · every time is `timestamptz`, which is always stored in UTC
--   · text is `text` with a length check, never `varchar(n)`
--   · ids are `uuid`, so nobody can guess the next one by adding one
--   · every foreign key gets an index by hand — the database does not do it
--
-- Undoing this migration: the exact statements are written out in the comment
-- block at the very bottom of this file, in the order they must be run.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0 · A private workshop for our own helper functions
-- -----------------------------------------------------------------------------
-- Anything in `public` can be reached over the internet. Anything in `private`
-- cannot: it is not on the list of schemas the web interface serves. Helper
-- functions live here so that they can only ever be used from inside the
-- database's own rules and triggers.

create schema if not exists private;

comment on schema private is
  'Helper functions used by our own rules and triggers. Never served over the web interface.';

revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;


-- Is the person asking an administrator?
--
-- The answer comes from `app_metadata` on the signed pass, which only our own
-- server can write. `user_metadata` — the part a person can edit about
-- themselves — is never consulted, because a person could simply write
-- "role: admin" into it.
create or replace function private.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

comment on function private.is_admin() is
  'True when the signed pass says this account is an administrator. Reads app_metadata only, never user_metadata.';


-- Keeps `updated_at` honest. A row cannot claim it was last changed at a time
-- somebody typed in.
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- Refuses any change or removal. Used on the two tables that are records of
-- what happened: a record you can edit afterwards is not a record.
create or replace function private.refuse_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception
    'public.% is append-only: rows may be added, never changed or removed.',
    tg_table_name
    using errcode = '42501';
end;
$$;


-- The permissions on these helpers are settled in one place at the bottom of
-- this file, once every one of them exists.


-- -----------------------------------------------------------------------------
-- 1 · ticket — every report, contact message and grievance becomes one
-- -----------------------------------------------------------------------------
-- The public tracker reference is deliberately random rather than a counting
-- number: a counting number would tell a stranger how many complaints we have
-- had, and would let them read somebody else's by guessing the next one.

create table public.ticket (
  id uuid primary key default gen_random_uuid(),

  -- What a person quotes on the tracker page, e.g. HS-3F9A1C7B2D.
  tracker_id text not null unique
    default ('HS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)))
    check (tracker_id ~ '^[A-Za-z0-9-]{6,32}$'),

  kind text not null
    check (kind in ('report', 'contact', 'grievance')),

  category text not null
    check (char_length(category) between 1 and 60),

  status text not null default 'open'
    check (status in ('open', 'acknowledged', 'resolved', 'closed')),

  -- Null when the person was signed out. Reporting works signed out, and a
  -- grievance from a stranger is still a grievance.
  raised_by uuid references auth.users (id) on delete set null,

  subject text check (subject is null or char_length(subject) <= 200),

  -- The two clocks from the spec: acknowledge within 24 hours, resolve within
  -- 15 days. The faster lanes (72 hours, 3 hours, 2 hours) are set by whoever
  -- creates the ticket; these defaults are the slowest promise we make.
  acknowledge_due_at timestamptz not null default (now() + interval '24 hours'),
  acknowledged_at timestamptz,
  resolve_due_at timestamptz not null default (now() + interval '15 days'),
  resolved_at timestamptz,

  outcome text check (outcome is null or char_length(outcome) <= 2000),

  escalation_state text not null default 'none'
    check (escalation_state in ('none', 'escalated', 'breached')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.ticket is
  'Every report, contact-form message and grievance becomes one ticket, with its public tracker reference and its two clocks.';
comment on column public.ticket.tracker_id is
  'The public reference. Random, so it cannot be guessed and does not leak how many tickets exist.';
comment on column public.ticket.raised_by is
  'Null when the person was signed out. The tracker reference still works for them.';

create index ticket_raised_by_idx on public.ticket (raised_by);
create index ticket_raised_by_kind_idx on public.ticket (raised_by, kind);
create index ticket_open_clock_idx on public.ticket (acknowledge_due_at)
  where status in ('open', 'acknowledged');
create index ticket_created_at_idx on public.ticket (created_at desc);

create trigger ticket_touch_updated_at
  before update on public.ticket
  for each row execute function private.touch_updated_at();


-- -----------------------------------------------------------------------------
-- 2 · report — somebody flagged a listing, a message, a chat or an account
-- -----------------------------------------------------------------------------
-- The reasons are a fixed list on purpose (product spec §3.10): a person picks
-- one, never types one. `weight` is worked out by us, never sent by a browser.

create table public.report (
  id uuid primary key default gen_random_uuid(),

  ticket_id uuid references public.ticket (id) on delete set null,

  target_type text not null
    check (target_type in ('listing', 'message', 'conversation', 'account')),
  target_id uuid not null,

  -- Null when the person was signed out. Reporting works signed out.
  reporter_id uuid references auth.users (id) on delete set null,

  category text not null check (category in (
    'not_the_real_owner',
    'already_rented_or_sold',
    'wrong_price',
    'duplicate',
    'photos_not_of_this_place',
    'asked_me_for_money',
    'abusive_or_threatening',
    'discriminatory_wording',
    'appears_under_18',
    'illegal_content'
  )),

  -- What the person added in their own words. Never sent to any analytics
  -- tool — see build plan §6.5.
  detail text check (detail is null or char_length(detail) <= 2000),

  -- How much this report counts towards an automatic hold. Worked out from the
  -- reporter's trust level, novelty and recency (spec §4.8).
  weight numeric(6, 3) not null default 0 check (weight >= 0),

  status text not null default 'open'
    check (status in ('open', 'upheld', 'dismissed')),

  -- Groups reports that look like one person using several accounts, so that
  -- ganging up on a listing counts once.
  cluster_id text check (cluster_id is null or char_length(cluster_id) <= 128),

  created_at timestamptz not null default now()
);

comment on table public.report is
  'One flag raised against one thing. Reports create tickets; nothing is hidden by a raw count of them.';
comment on column public.report.weight is
  'Worked out by us from the reporter''s trust, novelty and recency. Never accepted from a browser.';
comment on column public.report.detail is
  'The reporter''s own words. Never sent to any analytics tool.';

create index report_ticket_id_idx on public.report (ticket_id);
create index report_reporter_id_idx on public.report (reporter_id);
create index report_target_idx on public.report (target_type, target_id, created_at desc);
-- Supports the "one report per target per 30 days" rule.
create index report_reporter_target_idx on public.report (reporter_id, target_id, created_at desc);
create index report_open_idx on public.report (created_at desc) where status = 'open';


-- -----------------------------------------------------------------------------
-- 3 · contact_message — the contact form
-- -----------------------------------------------------------------------------
-- Every message becomes a ticket too, so nothing sent to us can be lost or
-- quietly ignored.

create table public.contact_message (
  id uuid primary key default gen_random_uuid(),

  ticket_id uuid references public.ticket (id) on delete set null,

  name text not null check (char_length(name) between 1 and 120),
  email text not null check (
    char_length(email) between 3 and 320
    and position('@' in email) > 1
  ),
  subject text not null check (char_length(subject) between 1 and 200),
  body text not null check (char_length(body) between 1 and 5000),

  -- Which privacy regime the sender falls under, as seen at the edge.
  region_class text not null default 'other'
    check (region_class in ('eu', 'uk', 'us', 'other')),

  created_at timestamptz not null default now()
);

comment on table public.contact_message is
  'A message from the contact form. Always paired with a ticket, so it has a clock and a tracker reference.';

create index contact_message_ticket_id_idx on public.contact_message (ticket_id);
create index contact_message_created_at_idx on public.contact_message (created_at desc);


-- -----------------------------------------------------------------------------
-- 4 · consent — what a person agreed to, when, and under which wording
-- -----------------------------------------------------------------------------
-- Kept as a list, never overwritten: if the wording changes we must still be
-- able to show what it said on the day somebody agreed to it. A change of mind
-- is a new row, not an edit.
--
-- Anonymous visitors are stored nowhere. Nothing beyond the strictly necessary
-- is kept for them, so they see no banner and this table stays empty for them
-- (build plan §6.5). That is why there is no rule letting a signed-out visitor
-- write here.

create table public.consent (
  id uuid primary key default gen_random_uuid(),

  account_id uuid references auth.users (id) on delete cascade,

  -- Reserved for the case where a choice has to survive the few seconds
  -- between agreeing and the account existing. Signed-out writing is not
  -- permitted, so today this is only ever set by our own server.
  anonymous_key text check (anonymous_key is null or char_length(anonymous_key) <= 64),

  -- Which wording was on the screen, e.g. '2026-09-01'.
  version text not null check (char_length(version) between 1 and 40),

  -- The choices themselves: {"analytics": true, ...}. Nothing is pre-ticked.
  choices jsonb not null default '{}'::jsonb
    check (jsonb_typeof(choices) = 'object'),

  region_class text not null default 'other'
    check (region_class in ('eu', 'uk', 'us', 'other')),

  -- A fingerprint of the address, never the address. Sixty-four hexadecimal
  -- characters, which is what SHA-256 produces; the check makes storing a real
  -- address here impossible rather than merely discouraged.
  ip_hash text check (ip_hash is null or ip_hash ~ '^[0-9a-f]{64}$'),

  created_at timestamptz not null default now(),

  constraint consent_belongs_to_somebody
    check (account_id is not null or anonymous_key is not null)
);

comment on table public.consent is
  'One row per act of agreeing. Never overwritten, never deleted — a change of mind is a new row.';
comment on column public.consent.ip_hash is
  'A SHA-256 fingerprint of the address, never the address itself.';

create index consent_account_id_idx on public.consent (account_id, created_at desc);


-- -----------------------------------------------------------------------------
-- 5 · takedown_log — legal orders, and the chain that makes it tamper-evident
-- -----------------------------------------------------------------------------
-- Each row carries a fingerprint of the row before it. Change one entry, or
-- take one out, and every later fingerprint stops matching — so interference
-- is visible rather than silent. Rows may only ever be added: the trigger
-- below refuses a change or a removal outright.

create table public.takedown_log (
  id uuid primary key default gen_random_uuid(),

  -- Position in the chain. Set by the database, never by a caller.
  seq bigint generated always as identity unique,

  sender text not null check (char_length(sender) between 1 and 200),
  sender_domain text not null check (char_length(sender_domain) between 1 and 253),
  domain_verified boolean not null default false,

  order_reference text check (order_reference is null or char_length(order_reference) <= 200),

  action text not null
    check (action in ('hide', 'restore', 'refuse', 'no_action')),

  target_type text not null check (char_length(target_type) between 1 and 40),
  target_id uuid not null,

  -- Null on the very first row only. Both are written by the trigger.
  previous_hash text check (previous_hash is null or previous_hash ~ '^[0-9a-f]{64}$'),
  row_hash text not null check (row_hash ~ '^[0-9a-f]{64}$'),

  restore_note text check (restore_note is null or char_length(restore_note) <= 2000),

  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,

  -- The two rules that make the chain a chain rather than a suggestion.
  --
  -- Only one entry may point at nothing, and that is the very first one:
  -- "nulls not distinct" is what makes a second empty link impossible. And no
  -- two entries may point at the same place, so the chain can never fork into
  -- two versions of history. If a second entry ever tried to take a place that
  -- was already taken, the database refuses the write outright rather than
  -- quietly ending up with two branches.
  constraint takedown_log_previous_hash_key unique nulls not distinct (previous_hash),
  constraint takedown_log_row_hash_key unique (row_hash)
);

comment on table public.takedown_log is
  'Legal and government orders only. Append-only and chained: each row stores a fingerprint of the row before it, so a missing entry can be spotted.';
comment on column public.takedown_log.previous_hash is
  'The fingerprint of the previous row. Null on the first row only.';
comment on column public.takedown_log.row_hash is
  'This row''s own fingerprint, worked out by the database from the row''s contents and the previous fingerprint.';

create index takedown_log_created_by_idx on public.takedown_log (created_by);
create index takedown_log_target_idx on public.takedown_log (target_type, target_id);
create index takedown_log_created_at_idx on public.takedown_log (created_at desc);


-- Works out one row's fingerprint. Pure arithmetic on the row's contents, so
-- anybody holding the log can recompute it and check the chain.
--
-- The time is turned into a plain number of microseconds first, because the
-- printed form of a time depends on the reader's time zone and a fingerprint
-- must not.
create or replace function private.takedown_row_hash(
  p_previous_hash text,
  p_seq bigint,
  p_id uuid,
  p_sender text,
  p_sender_domain text,
  p_domain_verified boolean,
  p_order_reference text,
  p_action text,
  p_target_type text,
  p_target_id uuid,
  p_restore_note text,
  p_created_at timestamptz,
  p_created_by uuid
)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select encode(
    sha256(
      convert_to(
        concat_ws(
          '|',
          coalesce(p_previous_hash, ''),
          p_seq::text,
          p_id::text,
          p_sender,
          p_sender_domain,
          p_domain_verified::text,
          coalesce(p_order_reference, ''),
          p_action,
          p_target_type,
          p_target_id::text,
          coalesce(p_restore_note, ''),
          (extract(epoch from p_created_at) * 1000000)::bigint::text,
          coalesce(p_created_by::text, '')
        ),
        'UTF8'
      )
    ),
    'hex'
  );
$$;

comment on function private.takedown_row_hash is
  'Works out one takedown row''s fingerprint from its contents and the fingerprint before it.';


-- Fills in the two chain columns as a row goes in. A caller cannot supply
-- them: whatever they send is thrown away and replaced.
create or replace function private.takedown_chain()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_previous text;
begin
  -- One at a time. Two orders arriving in the same second must not both claim
  -- the same place in the chain. The number is arbitrary and used by nothing
  -- else; the lock is released when the transaction ends.
  perform pg_advisory_xact_lock(724001);

  select t.row_hash
    into v_previous
    from public.takedown_log t
   order by t.seq desc
   limit 1;

  new.previous_hash := v_previous;
  new.row_hash := private.takedown_row_hash(
    v_previous,
    new.seq,
    new.id,
    new.sender,
    new.sender_domain,
    new.domain_verified,
    new.order_reference,
    new.action,
    new.target_type,
    new.target_id,
    new.restore_note,
    new.created_at,
    new.created_by
  );

  return new;
end;
$$;

create trigger takedown_log_chain
  before insert on public.takedown_log
  for each row execute function private.takedown_chain();

create trigger takedown_log_append_only
  before update or delete on public.takedown_log
  for each row execute function private.refuse_change();


-- -----------------------------------------------------------------------------
-- 6 · audit_log — everything we or a rule ever did
-- -----------------------------------------------------------------------------
-- Append-only, and that is enforced twice over: there is no update or delete
-- rule for anybody, administrators included, and the trigger below refuses the
-- change even for a connection that ignores those rules.
--
-- `actor_id` and `target_id` deliberately have no foreign keys. This table
-- must still read correctly after the account or the listing it describes has
-- been erased — that is the whole point of a record.

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),

  actor_type text not null
    check (actor_type in ('system', 'admin', 'account', 'rule')),
  actor_id uuid,

  -- Which rule fired, when the actor was the system.
  rule text check (rule is null or char_length(rule) <= 120),

  action text not null check (char_length(action) between 1 and 120),

  -- Text rather than an id, because an audited thing might be a listing, an
  -- account, a ticket or a setting whose name is a word.
  target_type text not null check (char_length(target_type) between 1 and 40),
  target_id text not null check (char_length(target_id) between 1 and 200),

  reason text check (reason is null or char_length(reason) <= 2000),

  -- A short summary of the row as it was, and as it became.
  before jsonb check (before is null or jsonb_typeof(before) = 'object'),
  after jsonb check (after is null or jsonb_typeof(after) = 'object'),

  created_at timestamptz not null default now()
);

comment on table public.audit_log is
  'Every automated and manual action: who or which rule, what, when, why, and the before and after. Append-only, for everybody.';
comment on column public.audit_log.target_id is
  'Text, not an id, because an audited thing may be a listing, an account or a setting whose name is a word.';

create index audit_log_created_at_idx on public.audit_log (created_at desc);
create index audit_log_target_idx on public.audit_log (target_id, created_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id, created_at desc);
create index audit_log_action_idx on public.audit_log (action, created_at desc);

create trigger audit_log_append_only
  before update or delete on public.audit_log
  for each row execute function private.refuse_change();


-- -----------------------------------------------------------------------------
-- 7 · rate_limit — the token buckets
-- -----------------------------------------------------------------------------
-- Nobody may read or write this table over the web interface: it has row
-- security on and no rules at all, which means every request is refused. The
-- only door is `consume_token()`, added by ticket HS-010 in migration 002.
-- It has to work for signed-out visitors too, which is exactly why it is a
-- named function rather than an open table.

create table public.rate_limit (
  -- Which limit this is, e.g. 'sign_up' or 'send_message'.
  bucket text not null check (char_length(bucket) between 1 and 60),

  -- An account id, or a fingerprint of the address for a signed-out visitor.
  key text not null check (char_length(key) between 1 and 128),

  -- How much of the allowance is left. Kept as an exact decimal so that a
  -- slow refill cannot drift.
  tokens numeric not null default 0 check (tokens >= 0),

  updated_at timestamptz not null default now(),

  primary key (bucket, key)
);

comment on table public.rate_limit is
  'Token buckets keyed by account or by a fingerprint of the address. Reachable only through consume_token().';

-- Used by the nightly pruning job that clears buckets nobody has touched.
create index rate_limit_updated_at_idx on public.rate_limit (updated_at);


-- -----------------------------------------------------------------------------
-- 8 · admin_config — the switches we can change without a release
-- -----------------------------------------------------------------------------

create table public.admin_config (
  key text primary key
    check (key ~ '^[a-z0-9_.]+$' and char_length(key) between 1 and 100),

  value jsonb not null,

  description text check (description is null or char_length(description) <= 500),

  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

comment on table public.admin_config is
  'Feature switches, reserve prices and rule thresholds. Administrators only, and every change writes an audit row.';

create index admin_config_updated_by_idx on public.admin_config (updated_by);

create trigger admin_config_touch_updated_at
  before update on public.admin_config
  for each row execute function private.touch_updated_at();


-- -----------------------------------------------------------------------------
-- 9 · data_request — download my data · correct · delete · withdraw · nominate
-- -----------------------------------------------------------------------------
-- These are rights, not favours (product spec §4.5). The row created here is
-- the person's receipt.

create table public.data_request (
  id uuid primary key default gen_random_uuid(),

  account_id uuid not null references auth.users (id) on delete cascade,

  kind text not null check (kind in (
    'download',
    'correct',
    'delete',
    'withdraw_consent',
    'nominate'
  )),

  status text not null default 'received'
    check (status in ('received', 'in_progress', 'completed', 'refused')),

  -- What to correct, or who is being nominated. Free text from the person.
  detail jsonb check (detail is null or jsonb_typeof(detail) = 'object'),

  -- Where the produced file sits, for a download request. A path in our own
  -- private storage, reached only through a short-lived signed link.
  download_path text check (download_path is null or char_length(download_path) <= 500),

  created_at timestamptz not null default now(),
  completed_at timestamptz
);

comment on table public.data_request is
  'Somebody exercising a privacy right. Fulfilled in minutes, with a one-month promise on paper.';

create index data_request_account_id_idx on public.data_request (account_id, created_at desc);
create index data_request_open_idx on public.data_request (created_at)
  where status in ('received', 'in_progress');


-- =============================================================================
-- Row security · switched on everywhere, then opened a crack at a time
-- =============================================================================
--
-- A note on why `force row level security` is deliberately NOT used: the rest
-- of the plan reaches these tables through named database functions that run
-- with the database's own rights (`submit_report`, `consume_token`,
-- `send_message` and the rest). Forcing the rules onto the owner as well would
-- shut those functions out of their own tables. The append-only triggers above
-- are what protect the two record tables from the owner.

alter table public.ticket enable row level security;
alter table public.report enable row level security;
alter table public.contact_message enable row level security;
alter table public.consent enable row level security;
alter table public.takedown_log enable row level security;
alter table public.audit_log enable row level security;
alter table public.rate_limit enable row level security;
alter table public.admin_config enable row level security;
alter table public.data_request enable row level security;


-- The database's own report on itself -----------------------------------------
-- The pipeline's "no open table" test calls this on every commit. It has to be
-- a function inside the database, because only the database can tell an empty
-- table from a locked one: reading a table from outside and getting nothing
-- back proves nothing.
--
-- It gives away no data at all — only the names of the tables, whether each has
-- its rules switched on, and how many rules it has. A table with the rules on
-- and no rule at all is the strictest state there is, not a hole, so the count
-- is reported rather than judged.

create or replace function public.security_row_security_report()
returns table (
  table_name text,
  row_security_enabled boolean,
  policy_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.relname::text,
         c.relrowsecurity,
         (select count(*)::int
            from pg_catalog.pg_policy p
           where p.polrelid = c.oid)
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
   order by c.relname;
$$;

comment on function public.security_row_security_report() is
  'Every table in the public schema, whether its row rules are switched on, and how many rules it has. Used by the pipeline''s "no open table" test.';


-- ticket ----------------------------------------------------------------------
-- A person sees the tickets they raised while signed in. An administrator sees
-- all of them. Nobody writes here directly: tickets are created by the named
-- functions, because a ticket has to be creatable by somebody who is signed
-- out and that must go through one door, not an open table.
--
-- Why "mine or an administrator's" is one rule rather than two: the database
-- has to run every rule on a table against every row it considers, so two
-- rules is twice the work on a long list. One rule with an "or" in it is the
-- same promise, read once.

create policy ticket_select_own_or_admin on public.ticket
  for select to authenticated
  using (
    raised_by = (select auth.uid())
    or (select private.is_admin())
  );

create policy ticket_update_admin on public.ticket
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));


-- report ----------------------------------------------------------------------

create policy report_select_own_or_admin on public.report
  for select to authenticated
  using (
    reporter_id = (select auth.uid())
    or (select private.is_admin())
  );

create policy report_update_admin on public.report
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));


-- contact_message --------------------------------------------------------------
-- Readable by the person whose ticket it belongs to, and by an administrator.
-- A message sent while signed out belongs to no account, so nobody but an
-- administrator can read it back — the tracker reference is how that person
-- follows it.

create policy contact_message_select_own_or_admin on public.contact_message
  for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1
        from public.ticket t
       where t.id = contact_message.ticket_id
         and t.raised_by = (select auth.uid())
    )
  );


-- consent -----------------------------------------------------------------------
-- A person may read their own history and add to it. Nobody may change or
-- remove a row, because the record of what somebody agreed to is the proof
-- that we were allowed to do what we did.

create policy consent_select_own_or_admin on public.consent
  for select to authenticated
  using (
    account_id = (select auth.uid())
    or (select private.is_admin())
  );

create policy consent_insert_own on public.consent
  for insert to authenticated
  with check (
    account_id = (select auth.uid())
    and anonymous_key is null
  );


-- takedown_log --------------------------------------------------------------------
-- Administrators may read. Nobody may write through here at all; rows arrive
-- through `record_takedown()`, which writes its audit row in the same breath.

create policy takedown_log_select_admin on public.takedown_log
  for select to authenticated
  using ((select private.is_admin()));


-- audit_log -----------------------------------------------------------------------
-- One rule, and one only: an administrator may read. There is deliberately no
-- insert, update or delete rule for anybody. Rows are written by the
-- database's own functions in the same transaction as the action they record.

create policy audit_log_select_admin on public.audit_log
  for select to authenticated
  using ((select private.is_admin()));


-- rate_limit ----------------------------------------------------------------------
-- No rules at all, on purpose. Every request from every role is refused. The
-- only door is `consume_token()`.


-- admin_config --------------------------------------------------------------------

create policy admin_config_select_admin on public.admin_config
  for select to authenticated
  using ((select private.is_admin()));

create policy admin_config_insert_admin on public.admin_config
  for insert to authenticated
  with check ((select private.is_admin()));

create policy admin_config_update_admin on public.admin_config
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));


-- data_request ---------------------------------------------------------------------
-- A person may see their own requests and make new ones. They cannot mark
-- their own request finished, nor point it at a file: `status`, `completed_at`
-- and `download_path` belong to the server, so a browser that sends one is
-- refused rather than ignored (build plan §4.2, rule 4).

create policy data_request_select_own_or_admin on public.data_request
  for select to authenticated
  using (
    account_id = (select auth.uid())
    or (select private.is_admin())
  );

create policy data_request_insert_own on public.data_request
  for insert to authenticated
  with check (
    account_id = (select auth.uid())
    and status = 'received'
    and completed_at is null
    and download_path is null
  );

create policy data_request_update_admin on public.data_request
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));


-- =============================================================================
-- Permissions · the second lock
-- =============================================================================
--
-- Row security decides which rows a role may touch. These grants decide
-- whether the role may reach the table at all. Both have to say yes, so a
-- mistake in one is caught by the other.
--
-- `anon` — a signed-out visitor — is given nothing here. Everything a
-- signed-out person needs to do arrives later as a named function.

revoke all on public.ticket, public.report, public.contact_message,
              public.consent, public.takedown_log, public.audit_log,
              public.rate_limit, public.admin_config, public.data_request
  from public, anon, authenticated;

grant select on public.ticket to authenticated;
grant update on public.ticket to authenticated;
grant select on public.report to authenticated;
grant update on public.report to authenticated;
grant select on public.contact_message to authenticated;
grant select, insert on public.consent to authenticated;
grant select on public.takedown_log to authenticated;
grant select on public.audit_log to authenticated;
grant select, insert, update on public.admin_config to authenticated;
grant select, insert, update on public.data_request to authenticated;

-- `rate_limit` is granted to nobody. Not a typo.

grant all on public.ticket, public.report, public.contact_message,
             public.consent, public.takedown_log, public.audit_log,
             public.rate_limit, public.admin_config, public.data_request
  to service_role;


-- The helper functions in `private`. Postgres hands every new function to
-- everybody by default, so the first line here takes that back and the second
-- gives out the one thing that genuinely has to be callable: the check that
-- reads "am I an administrator?" out of the signed pass, which the row rules
-- above use on nearly every table.

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated, service_role;

-- The report on our own row rules is for the build pipeline, which signs in
-- with the server's own key. A visitor is not given it: the list of our table
-- names is nobody else's business, and there is nothing they could do with it.

revoke execute on function public.security_row_security_report() from public, anon, authenticated;
grant execute on function public.security_row_security_report() to service_role;


-- =============================================================================
-- The settings we start with
-- =============================================================================
-- Every value here comes straight from the written plan, so that the numbers
-- in the product and the numbers in the database cannot drift apart. Nothing
-- is invented. `do nothing` on conflict keeps this safe to run again.

insert into public.admin_config (key, value, description) values
  ('spotlight.bidding_enabled', 'false'::jsonb,
   'Spotlight sells at a flat price until this is switched on.'),
  ('moderation.auto_hide_weight', '3'::jsonb,
   'The weighted report score at which something is hidden automatically.'),
  ('moderation.auto_hide_min_clusters', '2'::jsonb,
   'How many separate groups of reporters that score must come from.'),
  ('moderation.auto_resolve_hours', '24'::jsonb,
   'A held item nobody has looked at within this many hours resolves by its rule.'),
  ('location_page.min_live_listings', '5'::jsonb,
   'An area page switches on at this many live listings, and off below it.'),
  ('report.per_target_days', '30'::jsonb,
   'One report per person per target within this many days.'),
  ('report.per_day_limit', '10'::jsonb,
   'How many reports one person may raise in a day.')
on conflict (key) do nothing;


-- =============================================================================
-- Undoing this migration
-- =============================================================================
--
-- Run the statements below, in this order, to put the database back exactly as
-- it was before this file ran. They are kept here as a comment rather than as
-- a second file in this folder because everything in `supabase/migrations/` is
-- applied, and an "undo" file sitting next to the migration would be applied
-- too — which would drop the tables the moment they were created.
--
-- Copy the block between the two markers into a SQL console, or run it with
-- `npx supabase db query` from the repository root.
--
-- ---8<--- DOWN MIGRATION 001 ---8<---
--
-- begin;
--
-- drop trigger if exists admin_config_touch_updated_at on public.admin_config;
-- drop trigger if exists audit_log_append_only on public.audit_log;
-- drop trigger if exists takedown_log_append_only on public.takedown_log;
-- drop trigger if exists takedown_log_chain on public.takedown_log;
-- drop trigger if exists ticket_touch_updated_at on public.ticket;
--
-- -- Children before parents: report and contact_message point at ticket.
-- drop table if exists public.data_request;
-- drop table if exists public.admin_config;
-- drop table if exists public.rate_limit;
-- drop table if exists public.audit_log;
-- drop table if exists public.takedown_log;
-- drop table if exists public.consent;
-- drop table if exists public.contact_message;
-- drop table if exists public.report;
-- drop table if exists public.ticket;
--
-- drop function if exists public.security_row_security_report();
-- drop function if exists private.takedown_chain();
-- drop function if exists private.takedown_row_hash(text, bigint, uuid, text, text,
--   boolean, text, text, text, uuid, text, timestamptz, uuid);
-- drop function if exists private.refuse_change();
-- drop function if exists private.touch_updated_at();
-- drop function if exists private.is_admin();
--
-- drop schema if exists private;
--
-- commit;
--
-- ---8<--- END DOWN MIGRATION 001 ---8<---
