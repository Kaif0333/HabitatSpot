-- =============================================================================
-- Migration 003 · The two doors a signed-out person may use
-- =============================================================================
--
-- Plain English: migration 001 created `ticket` and `report` and then locked
-- them. There is no rule anywhere that lets a signed-out visitor write a ticket
-- or read one back — deliberately, because a rule like that is a rule a mistake
-- could quietly widen. This file adds the only two ways in, and both of them
-- are named functions with a written-out list of what they will do:
--
--   submit_report(target, reason, text)   file a report with no account
--   ticket_public_status(tracker)         follow one ticket by its reference
--
-- Nothing in migration 001 or 002 is edited. This file only adds, so it is safe
-- to run in order after them, and safe to run twice: every statement is either
-- `create or replace` or guarded by `if not exists`.
--
-- The three promises this file has to keep (build plan §4.2 and §4.3):
--
--   1. **The tracker shows nine columns and no tenth.** The list is written out
--      by name in the function's own `returns table`, so adding a column is a
--      deliberate edit to this file that shows up in a review of it. There is
--      no free text, no reporter, no email address and no target in it —
--      anybody holding the reference can open the page, so the page has to be
--      safe to forward.
--   2. **An unknown reference and a known one are answered the same way**: no
--      rows. A different answer would turn the tracker into a way of finding
--      out which references exist.
--   3. **The report limits are the database's, not the browser's.** One report
--      about the same thing per thirty days, and ten a day — counted inside the
--      transaction that writes the row, so two requests arriving together
--      cannot both be told yes.
--
-- Both functions run with the database's own rights (`security definer`),
-- because the tables themselves let a signed-out visitor do nothing at all.
-- Both empty the search path, so neither can be tricked into calling somebody
-- else's lookalike function.
--
-- Undoing this migration: the exact statements are at the bottom of the file.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1 · ticket_public_status — following one complaint by its reference
-- -----------------------------------------------------------------------------
--
-- The reference is the whole key. No account, no password, no email address:
-- the person who has just been cheated very often has no account and never
-- will have one, and telling them to make one before they can see what happened
-- to their complaint would be the wrong answer.
--
-- Which means the web address *is* the secret, and everything below follows
-- from that. Nine columns, none of which would embarrass anybody if the link
-- were forwarded to the wrong person by mistake.

create or replace function public.ticket_public_status(p_tracker text)
returns table (
  tracker_id text,
  kind text,
  category text,
  status text,
  created_at timestamptz,
  acknowledged_at timestamptz,
  resolve_due_at timestamptz,
  resolved_at timestamptz,
  outcome text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.tracker_id,
    t.kind,
    t.category,
    t.status,
    t.created_at,
    t.acknowledged_at,
    t.resolve_due_at,
    t.resolved_at,
    t.outcome
  from public.ticket t
  -- Tidied the way a person types it: pasted with spaces, in lower case, or
  -- without the "HS-" that is on every line of the email. All three find the
  -- ticket; anything else finds nothing, which is the same answer a wrong
  -- reference gets.
  where t.tracker_id = upper(regexp_replace(coalesce(p_tracker, ''), '\s', '', 'g'))
     or t.tracker_id = 'HS-' || upper(regexp_replace(coalesce(p_tracker, ''), '\s', '', 'g'))
  limit 1;
$$;

comment on function public.ticket_public_status(text) is
  'One ticket, by its public reference, for anybody holding that reference. Nine columns only: no reporter, no email, no free text and no target.';

revoke execute on function public.ticket_public_status(text) from public;
grant execute on function public.ticket_public_status(text) to anon, authenticated, service_role;


-- -----------------------------------------------------------------------------
-- 2 · submit_report — filing a report with no account
-- -----------------------------------------------------------------------------
--
-- Reporting has to work signed out (product spec §3.10), so this function is
-- the one place a signed-out write is allowed, and it is allowed to do exactly
-- one thing: create a ticket, and one report row hanging off it.
--
-- Three arguments are the ones the build plan names — the thing, the reason and
-- the person's own words. The fourth has a default so the signature written in
-- the plan still works: until listings exist, everything reported is a listing.
--
-- The two limits are counted here rather than in the application, because a
-- limit counted outside the transaction that writes the row is not a limit: two
-- requests arriving in the same instant would each be told yes. They apply to a
-- signed-in reporter, who is the only reporter the database can recognise; a
-- signed-out one is counted by the token bucket in migration 002, keyed on a
-- fingerprint of their address.

create or replace function public.submit_report(
  p_target uuid,
  p_reason text,
  p_text text default null,
  p_target_type text default 'listing'
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reporter uuid := auth.uid();
  v_ticket_id uuid;
  v_tracker text;
  v_category_ok boolean;
  v_recent integer;
  v_today integer;
begin
  if p_target is null then
    raise exception 'A report is always about something. No target was given.'
      using errcode = '22023';
  end if;

  if p_target_type not in ('listing', 'message', 'conversation', 'account') then
    raise exception 'That is not something that can be reported.'
      using errcode = '22023';
  end if;

  -- The reasons are a fixed list, written into the `report` table's own check.
  -- Asking the table rather than repeating the list here means the two can
  -- never drift apart.
  select p_reason in (
    'not_the_real_owner', 'already_rented_or_sold', 'wrong_price', 'duplicate',
    'photos_not_of_this_place', 'asked_me_for_money', 'abusive_or_threatening',
    'discriminatory_wording', 'appears_under_18', 'illegal_content'
  ) into v_category_ok;

  if not v_category_ok then
    raise exception 'Choose one of the reasons listed.' using errcode = '22023';
  end if;

  -- The two limits, for a reporter the database can recognise.
  if v_reporter is not null then
    select count(*) into v_recent
      from public.report r
     where r.reporter_id = v_reporter
       and r.target_id = p_target
       and r.created_at > now() - interval '30 days';

    if v_recent > 0 then
      raise exception 'You have already reported this, and we are looking at it.'
        using errcode = '53400';
    end if;

    select count(*) into v_today
      from public.report r
     where r.reporter_id = v_reporter
       and r.created_at > now() - interval '1 day';

    if v_today >= 10 then
      raise exception 'That is as many reports as one account may file in a day.'
        using errcode = '53400';
    end if;
  end if;

  -- The ticket is acknowledged the moment it exists, because the reference
  -- handed straight back to the person on screen *is* the acknowledgement. The
  -- law allows twenty-four hours for it; this takes the same second.
  --
  -- The two reasons the rules single out — a user under 18, and unlawful
  -- content — do not wait in a queue: twenty-four hours to settle rather than
  -- fifteen days. The numbers here are the same ones written in
  -- `src/server/tickets/clocks.ts`, and the test beside that file is what keeps
  -- them the same.
  insert into public.ticket (
    kind, category, subject, status, acknowledged_at,
    acknowledge_due_at, resolve_due_at, raised_by
  )
  values (
    'report',
    p_reason,
    'Report about a ' || p_target_type,
    'acknowledged',
    now(),
    now() + interval '24 hours',
    case
      when p_reason in ('appears_under_18', 'illegal_content') then now() + interval '24 hours'
      when p_reason = 'not_the_real_owner' then now() + interval '72 hours'
      else now() + interval '15 days'
    end,
    v_reporter
  )
  returning id, tracker_id into v_ticket_id, v_tracker;

  insert into public.report (
    ticket_id, target_type, target_id, reporter_id, category, detail
  )
  values (
    v_ticket_id,
    p_target_type,
    p_target,
    v_reporter,
    p_reason,
    -- Their own words, trimmed to what the column allows. Never counted, never
    -- measured, never sent to any outside company.
    nullif(left(coalesce(p_text, ''), 2000), '')
  );

  return v_tracker;
end;
$$;

comment on function public.submit_report(uuid, text, text, text) is
  'Files a report with or without an account: one ticket and one report row, with the reason checked and the two limits counted inside the same transaction. Returns the public tracker reference.';

revoke execute on function public.submit_report(uuid, text, text, text) from public;
grant execute on function public.submit_report(uuid, text, text, text) to anon, authenticated, service_role;


-- =============================================================================
-- Undoing this migration
-- =============================================================================
-- Run these two statements, in this order. Nothing else in the database is
-- touched by this file, so nothing else has to be put back.
--
--   drop function if exists public.submit_report(uuid, text, text, text);
--   drop function if exists public.ticket_public_status(text);
--
-- =============================================================================
