-- =============================================================================
-- Migration 002 · The rate limiter's two doors
-- =============================================================================
--
-- Plain English: migration 001 created the `rate_limit` table and then locked
-- it — row security is on and there is not a single rule, so every request from
-- every role is refused. That is deliberate. This file adds the only two ways
-- in, and both of them are named functions:
--
--   consume_token(...)    "may this person do this thing again, or not yet?"
--   prune_rate_limits()   the nightly tidy-up that clears buckets nobody has
--                         touched for a month
--
-- Nothing in migration 001 is edited. This file only adds.
--
-- The three promises this file has to keep (build plan §4.3 and §6.4):
--
--   1. **One statement.** The decision and the write are a single
--      `insert … on conflict … do update` — see the long note above the
--      function. Two statements would mean two people could each be told yes
--      for the last remaining token.
--   2. **No stack traces.** A refusal is an ordinary answer — three plain
--      values — not an error. The words a person reads are written in
--      `src/server/rules/limits.ts`; this file only says "no, and in this many
--      seconds".
--   3. **Nobody reads the table.** Both functions run with the database's own
--      rights (`security definer`) because the table itself lets nobody in.
--      Every argument is checked before it is used, and the search path is
--      emptied so a function cannot be tricked into calling somebody else's
--      lookalike.
--
-- Undoing this migration: the exact statements are at the bottom of the file.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1 · consume_token — the limiter itself
-- -----------------------------------------------------------------------------
--
-- **The token bucket, in plain English.** Every limit is a bucket that holds a
-- fixed number of tokens — say 20, for "messages you may send in an hour". A
-- message costs one token. The bucket fills back up steadily rather than all at
-- once: 20 tokens an hour is one token every three minutes. So somebody who
-- sends twenty messages in one minute waits three minutes for the twenty-first,
-- not a whole hour, and somebody who sends one an hour never notices the limit
-- exists. That is why it is a bucket and not a counter that resets on the hour.
--
-- **Why it is one statement, and why that matters.** The obvious way to write
-- this is: read the row, work out whether there is enough, then write the new
-- number back. Two people asking at the same instant would both read "one token
-- left" and both be told yes. The version below reads, works out and writes in
-- a single `insert … on conflict … do update`: the database holds the row still
-- for the whole of it, so the second person waits a fraction of a millisecond
-- and then sees the number the first one left behind. Never two yeses for one
-- token.
--
-- **How the answer comes back.** If there were enough tokens the update happens
-- and hands back the new balance, so a returned row *is* the yes. If there were
-- not, the `where` at the end of the conflict clause stops the update, nothing
-- comes back, and that silence *is* the no. Then — and only then — we look up
-- the row again to work out how long the wait is.
--
-- Arguments:
--   p_bucket          which limit this is, e.g. 'message_send.hour'
--   p_key             the one-way key the server makes for the person, the
--                     email or the address; never anything readable
--   p_capacity        how many are allowed in the window
--   p_refill_seconds  how long the window is, in seconds
--   p_cost            how much this one attempt costs (nearly always 1)

create or replace function public.consume_token(
  p_bucket text,
  p_key text,
  p_capacity numeric,
  p_refill_seconds numeric,
  p_cost numeric default 1
)
returns table (
  allowed boolean,
  retry_after_seconds integer,
  tokens_left numeric
)
language plpgsql
volatile
security definer
set search_path = ''
-- A limiter that hangs is worse than no limiter: it holds up the very request
-- it was asked about. Three seconds is far longer than this ever needs.
set statement_timeout = '3s'
as $$
declare
  -- Tokens per second. 20 an hour is 0.00555… a second.
  v_rate numeric;
  -- What is left after a successful spend.
  v_tokens numeric;
  -- What was in the bucket when a spend was refused.
  v_available numeric;
begin
  -- ── The arguments are checked before anything is touched ─────────────────
  -- This function can be called by a signed-out visitor, because it has to
  -- work at the sign-up screen. So it trusts nothing it is handed.

  if p_bucket is null or p_bucket !~ '^[a-z][a-z0-9_.]{0,59}$' then
    raise exception 'consume_token: that is not one of our bucket names'
      using errcode = '22023';
  end if;

  -- Every key is the 64-character one-way key the server makes. Refusing any
  -- other shape means an outsider cannot aim this at somebody else's bucket:
  -- they would have to guess a key they have no way of working out.
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' then
    raise exception 'consume_token: the key must be the one-way key the server makes'
      using errcode = '22023';
  end if;

  if p_capacity is null or p_capacity <= 0 or p_capacity > 1000000 then
    raise exception 'consume_token: the allowance must be between 1 and a million'
      using errcode = '22023';
  end if;

  -- One second to thirty-one days. The longest limit in the plan is "one
  -- report about the same thing in thirty days" (product specification §4.4).
  if p_refill_seconds is null or p_refill_seconds < 1 or p_refill_seconds > 2678400 then
    raise exception 'consume_token: the window must be between a second and thirty-one days'
      using errcode = '22023';
  end if;

  if p_cost is null or p_cost <= 0 or p_cost > p_capacity then
    raise exception 'consume_token: the cost must be at least a fraction and no more than the allowance'
      using errcode = '22023';
  end if;

  v_rate := p_capacity / p_refill_seconds;

  -- ── The one statement ────────────────────────────────────────────────────
  -- A row that is not there yet is created with the first token already spent.
  -- A row that is there is refilled for the time since it was last touched,
  -- capped at the allowance, and then spent from — but only if there is enough
  -- in it, which is what the `where` on the last line decides.

  insert into public.rate_limit as rl (bucket, key, tokens, updated_at)
  values (p_bucket, p_key, p_capacity - p_cost, now())
  on conflict (bucket, key) do update
     set tokens = least(
                    p_capacity,
                    rl.tokens + extract(epoch from (now() - rl.updated_at)) * v_rate
                  ) - p_cost,
         updated_at = now()
   where least(
           p_capacity,
           rl.tokens + extract(epoch from (now() - rl.updated_at)) * v_rate
         ) >= p_cost
  returning rl.tokens into v_tokens;

  -- A row came back, so the spend happened.
  if found then
    return query select true, 0, v_tokens;
    return;
  end if;

  -- ── Refused: work out how long the wait is ───────────────────────────────
  -- Reading the row again is safe here because nothing is being changed. If a
  -- request that arrived at the same moment has since spent from the bucket,
  -- our figure is a little generous, which is the right way to be wrong: we
  -- would rather tell somebody "try in a minute" and be ready early than tell
  -- them a minute and refuse them again.

  select least(
           p_capacity,
           r.tokens + extract(epoch from (now() - r.updated_at)) * v_rate
         )
    into v_available
    from public.rate_limit r
   where r.bucket = p_bucket
     and r.key = p_key;

  v_available := coalesce(v_available, 0);

  return query
    select false,
           -- Never zero: "try again in 0 seconds" is not an answer.
           greatest(1, ceil((p_cost - v_available) / v_rate))::integer,
           v_available;
end;
$$;

comment on function public.consume_token(text, text, numeric, numeric, numeric) is
  'The rate limiter. One atomic statement: refills the bucket, spends from it if there is enough, and returns allowed plus the seconds to wait. The only door into public.rate_limit.';


-- -----------------------------------------------------------------------------
-- 2 · prune_rate_limits — the nightly tidy-up
-- -----------------------------------------------------------------------------
--
-- Why a tidy-up is needed at all: the table gains a row per person per limit,
-- and most of those people never come back. Without this the table grows for
-- ever, which is slow and, worse, keeps a one-way key attached to a timestamp
-- long after it means anything.
--
-- Why the floor of thirty-one days cannot be argued down: a bucket refills
-- steadily, so a bucket nobody has touched for longer than its own window is
-- already full. Deleting a full bucket and keeping it are the same thing —
-- the next visit starts from a full bucket either way. Delete *sooner* than
-- that and you hand somebody their allowance back early, which is a limit that
-- can be got round by waiting a few hours. The longest window in the plan is
-- thirty days ("one report about the same thing in thirty days"), so thirty-one
-- days is the earliest moment a delete is provably a no-op. The floor is
-- enforced here rather than left to whoever writes the scheduled job, because a
-- rule you have to remember is a rule that eventually gets forgotten.

create or replace function public.prune_rate_limits(
  p_older_than_hours integer default 744
)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
set statement_timeout = '60s'
as $$
declare
  -- Thirty-one days. See the note above: earlier than this is not a tidy-up,
  -- it is a free refill.
  c_floor_hours constant integer := 744;
  v_hours integer;
  v_removed integer;
begin
  v_hours := greatest(coalesce(p_older_than_hours, c_floor_hours), c_floor_hours);

  delete from public.rate_limit
   where updated_at < now() - make_interval(hours => v_hours);

  get diagnostics v_removed = row_count;
  return v_removed;
end;
$$;

comment on function public.prune_rate_limits(integer) is
  'Clears token buckets nobody has touched for at least thirty-one days, by which time every bucket in the plan has refilled and deleting it changes nothing. Run nightly.';


-- -----------------------------------------------------------------------------
-- 3 · Who may call them
-- -----------------------------------------------------------------------------
--
-- Postgres hands every new function to everybody, and this database hands new
-- functions in `public` to the three web roles on top of that, so the revokes
-- below name all four rather than trusting `public` to cover them. Migration
-- 001 does exactly the same for its one function; it is worth copying, because
-- a `revoke ... from public` on its own looks like it worked and does not.
--
-- `consume_token` is then given to signed-out visitors as well as signed-in
-- ones, and that is not an oversight: the sign-up screen, the email code and
-- the password-reset screen all have to be limited, and nobody is signed in at
-- any of them. Three things keep that safe:
--
--   · the key is a one-way key made on our server with a secret salt, so
--     nobody can aim a call at somebody else's bucket;
--   · the allowance is a *ceiling*, not a stored setting — every call clamps
--     the bucket to the allowance it was given, so a made-up generous
--     allowance is wiped by the next genuine check a fraction of a second
--     later;
--   · the table itself stays shut: even with permission to call this function,
--     nobody can read a single row of it.
--
-- `prune_rate_limits` is a different matter. It deletes, so only the server's
-- own key may call it — a browser never can, whoever is signed in.

revoke execute on function public.consume_token(text, text, numeric, numeric, numeric)
  from public, anon, authenticated, service_role;
revoke execute on function public.prune_rate_limits(integer)
  from public, anon, authenticated, service_role;

grant execute on function public.consume_token(text, text, numeric, numeric, numeric)
  to anon, authenticated, service_role;

grant execute on function public.prune_rate_limits(integer) to service_role;


-- -----------------------------------------------------------------------------
-- 4 · The scheduled tidy-up
-- -----------------------------------------------------------------------------
--
-- First choice is the database's own scheduler, `pg_cron`, because it runs
-- whether or not the website is up (build plan §3.2). If it is not installed —
-- and on some plans it cannot be — this block says so in the log and changes
-- nothing, and the fallback takes over:
--
--   **The fallback, written down so it is not folklore.** A scheduled web
--   address, `/api/cron/prune-rate-limits`, calls `prune_rate_limits()` with
--   the server's own key. It refuses any request without the `CRON_SECRET`
--   setting, exactly like every other scheduled route, and the hosting
--   platform's scheduler calls it once a night. That route belongs to the
--   scheduled-jobs ticket; `src/server/rules/limits.ts` exports
--   `PRUNE_RATE_LIMITS` so the route has one place to read the function name
--   and the nightly time from.
--
-- Running this file twice is safe: `cron.schedule` replaces a job of the same
-- name rather than adding a second one.

do $$
begin
  begin
    create extension if not exists pg_cron;
  exception
    when others then
      raise notice 'pg_cron could not be switched on here (%). Falling back to the scheduled web address /api/cron/prune-rate-limits.', sqlerrm;
  end;

  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    begin
      perform cron.schedule(
        'habitatspot-prune-rate-limits',
        '25 3 * * *',
        'select public.prune_rate_limits();'
      );
      raise notice 'The nightly rate-limit tidy-up is scheduled in the database at 03:25 UTC.';
    exception
      when others then
        raise notice 'pg_cron is installed but the job could not be scheduled (%). Falling back to the scheduled web address /api/cron/prune-rate-limits.', sqlerrm;
    end;
  else
    raise notice 'pg_cron is not installed. The nightly rate-limit tidy-up runs from the scheduled web address /api/cron/prune-rate-limits instead.';
  end if;
end;
$$;


-- =============================================================================
-- Undoing this migration
-- =============================================================================
--
-- As in migration 001, the undo lives here as a comment rather than as a second
-- file, because everything in `supabase/migrations/` is applied — an "undo"
-- file sitting next to this one would be run the moment it was created.
--
-- ---8<--- DOWN MIGRATION 002 ---8<---
--
-- begin;
--
-- -- Only if pg_cron is installed; harmless to skip otherwise.
-- -- select cron.unschedule('habitatspot-prune-rate-limits');
--
-- drop function if exists public.prune_rate_limits(integer);
-- drop function if exists public.consume_token(text, text, numeric, numeric, numeric);
--
-- commit;
--
-- ---8<--- END DOWN MIGRATION 002 ---8<---
