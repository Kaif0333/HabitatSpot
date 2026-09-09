# HabitatSpot — Decisions

Two parts. Part 1 is every decision already made, with the date it was made. Part 2 is every decision still open, grouped, with a recommendation where we have one. When an open decision is made, move it to Part 1 with the date.

---

## Part 1 — Decisions made

### Scope and product

| Date | Decision |
|---|---|
| 2026-08-26 | HabitatSpot.com is the name and domain. A zero-brokerage marketplace: direct owners and employers, no hidden fees. |
| 2026-08-26 | Three modes: Stay & Rentals, Buy & Sell Property, Jobs. A floating liquid-glass toggle swaps the entire site. |
| 2026-08-26 | Everything is free except Premium (owners / employers) and Spotlight (featured slots). Seekers and candidates never pay. |
| 2026-08-26 | Rejected forever: pay-per-lead credits, legal services or contract drafting, home services, movers and logistics. |
| 2026-08-26 | Zero liability: never handle money between parties, never verify title. Every badge reads "owner-declared" or "employer-declared". |
| 2026-08-26 | No WhatsApp anywhere. All contact is on-site chat. |
| 2026-08-26 | No phone OTP, no SMS. A one-time email code at account creation only; never re-verified on later logins. |
| 2026-08-26 (round 3) | Global from day one. No town or country limit. Currency, units and maps work worldwide. India is the legal home. |
| 2026-08-26 (round 3) | All three modes live at launch. No launch order. |
| 2026-08-26 (round 3) | One account for the whole site. "Continue with Google" is the main button; email + password is the fallback. Switching modes never asks to log in. A new device asks once. |
| 2026-08-26 (round 3) | Chat is text-only first. |
| 2026-08-26 (round 3) | Fully automated operations after launch. The founder is named as Grievance Officer on the page; the system does the work. |
| 2026-08-26 (round 3) | Free tiers to start: Supabase Free, Vercel Hobby, Resend Free. Move Vercel to Pro the day money is charged. Photos on Cloudflare R2. |
| 2026-08-26 (round 3) | Premium feel for everyone. Assume a capable phone; fall back silently only for reduced motion or data-saver. |
| 2026-08-27 | Project documents live only on the founder's PC. Never republish the Blueprint as a hosted artifact (shared account). |
| 2026-08-29 | Buy & Sell sells anything: plots (city, town, remote, open field), houses, flats, rooms and studios, commercial, agricultural, farmhouses. |
| 2026-08-29 | Spotlight and bidding visuals must exist in all three modes (featured rail, leaderboard, countdown, dashboard panel, explainer). |
| 2026-08-29 | Spotlight: flat price first; weekly bidding switches on where three or more owners compete. Buy runs on a 4-week cycle. |
| 2026-08-29 | Premium = unlock contacts, alerts, ranking tie-break, label, analytics. The paywall appears only inline on "Unhide contact". |
| 2026-08-29 | The three non-cannibalisation rules: Premium never guarantees position; Spotlight never includes unlocks, alerts or analytics; Premium's Spotlight perks are informational only. |
| 2026-08-29 | Contact details typed in chat are hidden in both directions until the paying side unlocks. |

### Design and brand

| Date | Decision |
|---|---|
| 2026-08-26 | Apple-like calm; liquid glass, 3D, motion and video; "best in every way". Mobile-first. |
| 2026-08-26 (round 3) | Three colour temperatures on one design system: warm Stay (#E76F51 / #F4A261 / #FAF6F0), earth Buy (#1F6F5F / #2A9D8F / #F2EFE9), electric Jobs (#3A5BFF / #7B61FF / #F5F7FB). Charcoal #2B2B2B, cream #F5F5F3. |
| 2026-08-27 (Blueprint) | Glass is built in code and used only on floating controls (the mode toggle and the masked-contact chip). Never glass on content. |
| 2026-08-27 (Blueprint) | One object, one source: house, pin, key, briefcase, star, shield, bell and chat bubble are generated once and re-tinted per mode in code. Never redraw them. |
| 2026-08-27 (Blueprint) | Clay look for every icon and object; no chrome, no gloss; rim light from the lower-left; accent on at most one element per icon. |
| 2026-08-27 (Blueprint) | No brand names in prompts; no real landmarks; no identifiable faces; no readable signage; no AI photos passed off as real listings. |
| 2026-08-29 | No frame-scrub image sequences (too heavy). Motion = short realistic video loops plus code-driven motion (GSAP, CSS, View Transitions, R3F for Spot, glass, deed card, podium). |
| 2026-08-29 | Realism mandate: documentary cinematography, real settings worldwide, people mid-action never looking at the lens, motivated mixed light, one visible flaw per scene, per-mode grade applied in CSS (20–30%), golden hour on at most 2–3 shots per set. The earlier generated assets were judged too synthetic; see the 2026-09-05 row for the founder's revision of that judgement. |
| 2026-08-29 | Stay hero clips A/B (room assembling) retired. Curtain loops kept as a small accent. Bed + lamp turntable retired. Clay icons, Stay tiles, placeholder photos, handover-hands and parents-visiting stills stay in use. |
| 2026-08-29 | Loop pipeline: one `<video>` element, seam blended over 12 frames in ffmpeg, AV1 + H.264 under 1.5 MB, poster = first frame. No double-video trick. 1080p for the three desktop heroes; 720p for everything else. |
| 2026-08-29 | Inspiration verdicts: Skiper UI — use selectively (buy Premium pending founder OK); Aceternity — harvest about 12 free MIT components, do not buy Pro; Spline — authoring only, never embed the runtime; Recent.Design — taste reference only. Every borrowed piece is restyled to our tokens and passes a mobile budget gate. |
| 2026-08-29 | Banned effects (proposed as a written rule, pending founder confirmation): aurora, beams, lamp headers, meteors, sparkles, spotlight cards, glowing borders, 3D tilt cards, wobble cards, typewriter headlines, logo marquees, globes. Card hover = 2 px lift + shadow only. |
| 2026-08-29 | Motion (npm `motion`) for component micro-interactions; GSAP only for scroll-linked choreography. |
| 2026-09-02 | **AI crawlers: ALLOW (founder decision, was open item B8).** All reputable AI crawlers — search, user-fetch and training bots alike — are allowed in robots.txt and at the CDN; a new marketplace needs to be known by the answer engines more than it needs to withhold content. Block only abusive/unverified scrapers (existing rate-limit and honeypot rules stay). Revisit only if scraping becomes a real problem. Google Business Profile: honest path only — created only if a real, meetable office exists (founder to confirm at launch). |
| 2026-09-01 | **Text on the accent colour (was open decision E7).** Founder delegated the call. Decided after a rendered comparison of seven treatments judged on taste, accessibility law and system consistency: a per-mode `--hs-on-accent` token is the ONLY colour allowed for text on a solid accent fill — charcoal #1B1A17 on the Stay coral (5.6:1), white on the Buy green (6.0:1) and the Jobs blue (5.1:1), same values in dark. No size- or weight-based exceptions. Hover states lift or brighten the fill, never darken it (charcoal on a darker coral drops below 4.5:1). The tonal pair (`--hs-accent-soft` fill + `--hs-accent-ink` text) is the quiet secondary button, never the primary. Rejected: a deeper rust fill for buttons (two reds on one page), 19 px bold labels (razor-thin large-text exemption, fails on smaller buttons and non-Latin scripts), tonal-only (no hierarchy; muddy in dark). |
| 2026-09-01 | Accessibility polish (Stage 4): muted text darkened a step in the three light palettes so it reads at 4.5:1 on the second ground colour (Stay #66615A, Buy #565C58, Jobs #61667F); new `--hs-accent-ink` token = the accent as text on grounds and surfaces (Stay #B3431F, Buy #185C4F, Jobs #2946E6; dark Stay keeps #E76F51, dark Buy #4FB39A, dark Jobs #7D93FF). Buttons and fills keep `--hs-accent`; coloured text uses `text-hs-accent-ink`. |

### Decided on 5 September 2026 (visuals, icons, maps)

Recorded after the founder's pass over the code visuals and the asset plan. Each row is now the rule; where a card in the register says something else, the row below wins.

| Date | Decision |
|---|---|
| 2026-09-05 | **Jobs hero backdrop: the calm Blueprint version.** Three fixed bands of light behind frosted glass. They breathe brighter and softer on an 8-second cycle and drift by 2 px, no more, and the animation is capped so it costs almost nothing on a phone. The travelling bands, the floating discs, the corner shimmer and the grain of the earlier build are dropped. |
| 2026-09-05 | **Neighbourhood map: one pulsing dot.** The map shows a single accent dot pulsing on an empty junction on a calm, label-free street plan. The earlier walking-time ring, the three listing pins and the "9 min walk" chip are retired; the map is a picture, not a tool, so it is also non-interactive. |
| 2026-09-05 | **Spot keeps his 60 % sphere; the app icon keeps the pin.** In cards and scenes Spot's body is a sphere at 60 % of the picture height. The app icon stays the flat logo-pin silhouette. They are deliberately two different objects: one is a character, the other is a mark. |
| 2026-09-05 | **The 3D app icon is built, with the flat icon as the fallback.** A cream 3D pin rendered in the browser, reviewable on `/icon-export`; the flat squircle stays the always-correct fallback and remains the source of every PNG icon and splash export. |
| 2026-09-05 | **Card radius: 24 px.** One radius for every card on the site (`--hs-radius-card`), with 16 px for a photo block inside a card and 6 px for text bars. Nothing else invents its own corner. |
| 2026-09-05 | **The deed card's face is a generated picture.** It was generated today and filed (`public/assets/buy/deed/buy-deed-face-1024.webp`, master in `assets/buy/deed/`). The card reads it through one constant (`DEED_FACE_TEXTURE_SRC`), so switching from the painted placeholder face to the real artwork is a one-line change and never touches the component. |
| 2026-09-05 | **Charcoal #2B2B2B only where the cards ask for it:** the logo mark, the favicon, Spot's eyes and the charcoal map-pin variant. It is not a text colour and it does not replace `--hs-ink`, which is unchanged. |
| 2026-09-05 | **Mode tints are done in CSS first.** One shared picture re-tinted by a masked colour overlay in code; a second image file is only generated when CSS genuinely cannot get there. This is why the toggle icons, the chat bubbles and the safety shield exist once, not three times. |
| 2026-09-05 | **Buy accent on fills: #1F6F5F.** The owner disc and every accent-filled button in Buy use #1F6F5F, not the #2A9D8F printed on the old card — white text on #2A9D8F fails the 4.5:1 rule. #2A9D8F stays the second accent for seals, pips and soft fills. |
| 2026-09-05 | **The sun became a crescent moon** in the "one night or one year" morph (asked for on 29 Aug, repeated 1 Sep, approved at Stage 4). Recorded so the card and the code stop disagreeing. |
| 2026-09-05 | **Splash screens use the Stay neutral only.** All twelve iOS launch images use the one warm neutral ground, so installing the app never flashes a mode colour the user has not chosen. |
| 2026-09-05 | **Satellite imagery: today's endpoint is gallery-only, and a keyed provider is a launch blocker.** The "Outline your plot" demo draws Esri World Imagery tiles with no key, which is fine for a private review page. Before the Buy landing page is public it must move to a keyed provider — Google Map Tiles satellite, or Esri Location Platform with our own API key — with the licence and per-1,000-tile cost checked first. This blocks launch, not the gallery. |

### Stack and operations

| Date | Decision |
|---|---|
| 2026-08-26 | Next.js + Supabase + Vercel. Supabase and Vercel connected as tooling. |
| 2026-08-29 | Full stack: Next.js 16, Tailwind v4, shadcn, motion, gsap, React Three Fiber, MapLibre; Supabase (free, one region, Mumbai recommended); Vercel (Hobby now, Pro when charging); Resend; Cloudflare R2; Razorpay with UPI AutoPay; PostHog (EU cloud), Sentry (EU), Vercel Web Analytics; web push + email; PWA. |
| 2026-08-29 | Bannerless analytics for anonymous visitors: Vercel Analytics (cookieless) + Sentry errors only (no replay) + PostHog cookieless until consent. Self-hosted fonts. No third-party pixels at launch. |
| 2026-08-29 | Security posture: RLS on every table; contacts in an owner-only table; message secrets readable only by the unlock function; CI tests for the masking invariant; nonce CSP; own nightly backups; admin MFA. |
| 2026-08-29 | Legal posture: India intermediary (IT Rules 2021 as amended 2026, DPDP 2023 and Rules 2025, Consumer Protection E-Commerce Rules, GST 18%, RERA disclaimers, Emigration Act rules for overseas jobs); GDPR-shaped notices for foreign visitors; 18+ only. |
| 2026-08-29 | A one-month generation plan only, no renewal. Assets generated by the assistant on the founder's account in approval batches (no batch above about 90 credits without approval was the earlier rule; the fitted plan uses five gated batches). Best tier only on the three mode heroes; standard tier on chooser panels and section loops; the stills model for photographs. Superseded on 2026-09-05 — see below. |
| 2026-09-05 | The original Blueprint is the final plan: 38 generated items and 31 code visuals, generated within 563 credits with 100 held in reserve; the video model runs on the high tier for the three mode heroes and the standard tier for every loop. The 29 Aug shot plan is superseded. |
| 2026-09-05 | The earlier-era icons, tiles, placeholders and lifestyle stills stay approved — the founder's judgement of 29 Aug is revised. The retired Stay hero clips are re-judged on their own merits. |
| 2026-08-29 | Build order: code visuals first, in four gated stages (20 / 50 / 80 / 100), reviewed on a private `/gallery` page; then pages in five gated stages; generated assets integrated at code-visual Stage 3. |
| 2026-08-29 (evening) | "Start Building the code assets" — build mode is on, scoped to code visuals. No page code until the gallery stages are approved. |
| 2026-09-08 | The database is the founder's existing project **HabitatSpot**, reference `qejonbtwlpnmlgwgdkyt`, region **ap-northeast-1 (Tokyo)**, Postgres 17 — verified the same day with the founder's own access token (kept in `.env.local`, never committed). This supersedes the earlier Mumbai recommendation (D1): the project already exists and cannot move regions; Tokyo is acceptable because every public page is served from the edge cache and only signed-in actions pay the distance. Migrations 001 (public tables) and 002 (rate limits) were applied to it the same day and the database types were generated from it. |
| 2026-09-08 | Migrations live at the **repository root**, in `supabase/`, not inside `habitatspot/`. That is where the hosting integration looks for them, so moving them would quietly stop deployments applying them. `supabase/config.toml` is initialised there with `project_id = "habitatspot"`. `habitatspot/scripts/db.mjs` is the only helper anybody needs: `list`, `new`, `push`, `types`, `status`. Nobody edits the live database by hand. |
| 2026-09-08 | Three ways to reach the database, and no fourth. A browser client and a server client (both carrying the person's own session, so the database's own rules still apply), and one full-rights client that ignores those rules — allowed **only** from `src/app/api/**` and `src/server/jobs/**`, enforced by a style rule and by a guard that throws at run time. Every read and write for a signed-in person goes through `src/server/dal/`, where the first line of every function works out who is asking; a test calls each of them with nobody signed in and fails the build unless every one refuses. |
| 2026-09-08 | **The service register (HS-095).** Every company outside HabitatSpot is named once, in `src/server/services/registry.ts`, with its region, what of a person's reaches it, and what it costs a month. Nothing else names one. The processors table on the privacy page is printed from that same file, so the page cannot fall behind what we actually use, and a service that is not in the register cannot be used because the page would not name it. Each service is one small interface with a stub that refuses out loud, naming the missing setting — so swapping a company is one file. |
| 2026-09-08 | **The nine services, and what each costs.** Email: **Resend**, sending region European Union (Ireland) — free to 3,000 messages a month, about USD 20 a month above that. Street map: **OpenFreeMap** (Germany) — free, no key. Satellite: **Esri World Imagery** (United States) — free on the keyless review endpoint, and a keyed plan is still a launch blocker (see the 5 September row). Address lookup: **Photon**, by Komoot on OpenStreetMap data (Germany) — free. Bot check: **Cloudflare Turnstile** — free, no cap. Exchange rates: **frankfurter.app** (Europe, European Central Bank figures) — free. Error capture: **our own `error_log` table** — nothing, and no outside error service, so a stack trace with somebody's details in it cannot leave the building. Payments: **Razorpay** (India) — no monthly fee, about 2 % plus tax per payment. Backups: **Cloudflare R2** (Asia-Pacific) — free below 10 GB. **Total at launch: about USD 0 a month**, rising to about USD 20 for email at volume, plus Razorpay's per-payment fee; USD 45 more once the hosting and database move to their paid tiers on the day money is first taken. |
| 2026-09-08 | **Resend's sending region is the European Union (Ireland).** The founder's answer 10 named the company but not the region. The European region is used because it is the strictest of the choices on offer and costs nothing extra; changing it is a setting on the account and one line in the register. |
| 2026-09-08 | **The map and address lookup are proxied through our own domain**, at `/api/tiles/...` and `/api/geocode`, with cache headers and a rate-limit check on every request. A map or address request tells whoever answers it exactly which street somebody is looking at, and the privacy page promises that no outside company learns who is reading. The satellite picture is proxied the same way and, without a key, is refused outright on the live site rather than quietly breaking the licence. |
| 2026-09-08 | **Fonts are our own files.** They are downloaded when the site is built and served from habitatspot.com, so no page ever asks a font company for a typeface. The security policy allows a typeface from our own domain and nowhere else, and a test fails the build if any file in the project names a font company's address. |
| 2026-09-08 | **A missing setting names itself at start-up.** Every setting is listed in `.env.example` with a plain-English line above it; when one is missing, the server writes the company's name, the missing setting and the checkpoint it is needed by into its own log the moment it starts, and the service that needs it refuses with the same name the moment anything tries to use it. Nothing fails silently, and nothing fails for the first time in front of a visitor. |
| 2026-09-08 | **One command runs every gate, and the pipeline runs that one command.** `npm run gates` (`habitatspot/scripts/gates.mjs`) runs, in order: typecheck, eslint, build, the two checks on the build output described in the next two rows, the media budget, the colour rule, the style rule, the tests including the seven security tests, then the audit and the review screenshots against a copy of the site the script starts on its own port and stops again. Any stage can be run alone (`--only=colours`), and `--self-test` proves the script's own two rules still bite without needing a broken build. `.github/workflows/gates.yml` runs that same command on every push and every pull request, on the Node version named in `habitatspot/package.json`. Nothing else is added to the pipeline: if a rule matters it goes into a gate script, where a developer can run it too. |
| 2026-09-08 | **Preview settings and live settings are separate, and the gates hold neither of the dangerous ones.** The gates job runs in the pipeline's `preview` environment and is given only settings that are safe in a browser. The live site's settings live in a separate `production` environment, used only by the deployment and the nightly backup. The job refuses to start if a key with rights over anybody's data — the full-rights database key, the payment secret, the payment webhook secret or the backup store secret — is visible to it, and it is told only whether each one exists, never its value. No step in either pipeline file prints a setting. |
| 2026-09-08 | **A key a browser could read fails the build.** After every build, `scripts/gates.mjs` reads every file a browser could be handed — everything under `.next/static`, and the finished pages under `.next/server/app` — and fails if it finds: the value of any server-only setting whose name says secret, a database token whose role is anything but `anon`, a new-style database secret key, a live payment secret, a payment webhook secret, a cloud storage access key, a private key file, or (on a preview build only) a live payment key. It also fails if any `NEXT_PUBLIC_` setting is named like a secret or holds one, because everything with that prefix is sent to the browser by definition. A finding names the setting and the file and never prints the value, so the pipeline's own log cannot become the leak. |
| 2026-09-08 | **The seven review-only pages are cut from the live build, not merely hidden from search.** `/gallery`, `/icon-export`, `/og-export`, `/spot-export`, `/tokens`, `/motion` and `/primitives` exist so the founder can approve a stage. `next.config.ts` counts `page.preview.tsx` as a page only when the build is not the live site (`VERCEL_ENV`), so a page named that way is a preview page and does not exist at all on habitatspot.com; the gate line fails a live build that still contains one of the seven. **Outstanding:** the seven `page.tsx` files under `src/app/(export)/` have not yet been renamed to `page.preview.tsx` — that rename belongs to whoever owns those files, and until it happens the switch is built and enforced but not yet armed. |
| 2026-09-08 | **What an error is allowed to remember.** A server error is written into our own `error_log` table through `src/server/log/error-log.ts`, and that file refuses three things whatever the caller passes: chat text, a contact detail, and a free-text report reason. Two nets do it — the scrubber blanks anything shaped like an address, a number, a link or a key, and then any extra fact whose name suggests a person wrote it (message, reason, comment, phone, email, address, search, and so on) or that runs longer than 80 characters is thrown away and counted. A row carries no account, no visitor address and no session: knowing *who* hit an error is not worth what it would cost if the log ever leaked. The table itself still has to be created by a migration, and the writer is handed in from our own API routes or the nightly jobs, because nowhere else may hold a database client with rights. |
| 2026-09-08 | **The nightly backup is a pipeline job, not a cron route.** `.github/workflows/nightly-backup.yml` runs at 19:30 UTC — 01:00 in India — and can also be run by hand. It takes three dumps with the database tools (`--role-only`, the schema, then `--data-only`), tars them, seals the tar with `openssl enc -aes-256-cbc -pbkdf2 -iter 600000` using a passphrase only we hold, writes the sealed file to Cloudflare R2 under `YYYY-MM-DD/database.tar.gz.enc`, reads the listing back so a night that silently wrote nothing is visible, and deletes everything from the machine afterwards. It runs in the `production` environment and needs `SUPABASE_DB_URL`, `BACKUP_ENCRYPTION_PASSPHRASE`, `BACKUPS_R2_ACCOUNT_ID`, `BACKUPS_R2_ACCESS_KEY_ID` and `BACKUPS_R2_SECRET_ACCESS_KEY` as secrets there, plus `BACKUPS_R2_BUCKET` as a variable. A backup nobody can read is worthless, so the passphrase is also written down away from this machine — losing it loses every backup. |

### The restore drill — PENDING

A backup nobody has ever restored is a hope, not a backup. The drill below is
the proof, and it is **not done yet**: no database is reachable from the
machine this was written on, so the nightly job has never run and nothing has
ever been restored. When it is done, write the date and the outcome in the
"Done on" line and move this section's heading to "The restore drill — done".

**Done on:** _pending_ — nobody has restored a nightly backup into a scratch
project yet. Do it the first week the database is reachable, and again after
any change to the backup job.

The drill, exactly as it is to be run. It never touches the live database:
everything goes into a throwaway project created for the purpose and deleted
afterwards.

```bash
# 1 · Take the newest sealed file out of the store.
#     ACCOUNT, BUCKET and the two keys come from the production environment.
NIGHT=$(date -u +%F)                     # or the night being tested
aws s3 cp "s3://$BUCKET/$NIGHT/database.tar.gz.enc" . \
  --endpoint-url "https://$ACCOUNT.r2.cloudflarestorage.com"

# 2 · Unseal it with the passphrase, and unpack the three files.
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 \
  -in database.tar.gz.enc -out database.tar.gz -pass env:BACKUP_PASSPHRASE
tar -xzf database.tar.gz                 # roles.sql, schema.sql, data.sql

# 3 · Put it into a NEW, EMPTY scratch project — never the live one.
#     SCRATCH_DB_URL is that project's connection address.
psql "$SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f roles.sql
psql "$SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f schema.sql
psql "$SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f data.sql

# 4 · Prove it is really there. Every count must match the live figures, and
#     the row-security tests must pass against the restored copy.
psql "$SCRATCH_DB_URL" -c "select relname, n_live_tup from pg_stat_user_tables order by relname;"
cd habitatspot && SUPABASE_DB_URL="$SCRATCH_DB_URL" npm run test:unit

# 5 · Delete the scratch project and the local files.
rm -f database.tar.gz database.tar.gz.enc roles.sql schema.sql data.sql
```

Three things the drill is really testing, in this order: that the passphrase we
hold actually opens the file, that the dump is complete enough to stand a
database up from nothing, and that the row-security rules survive the trip. A
restore that produces tables but loses the rules would be worse than no
restore, because it would look like success.


---

## Part 2 — Open decisions

Each row: the question, the options, our recommendation, and when it is needed. Founder answers go into Part 1 with a date.

### A. Product and monetisation

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| A1 | Does an owner's unlock reveal contacts both ways in that conversation? | Both ways · owner sees seeker only | Both ways (the seeker needs a number to visit) | P3 |
| A2 | Premium price points per currency | Founder sets | Keep India monthly price under the UPI AutoPay no-PIN cap to avoid silent renewal failures | P4 |
| A3 | Spotlight flat price per mode and city; reserve price; cycle boundary | Founder sets | Monday 00:00 IST cycle boundary; reserve at about 60% of flat price | P4 |
| A4 | Bidding trigger detail | Founder's rule "3+ competitors" · critic's "waitlist above 3 for 4 consecutive weeks" | Founder's rule, measured over 2 consecutive cycles to avoid flapping | P4 |
| A5 | Housing preference wording in India ("bachelors not allowed", "vegetarian only") | Allow with a flag · hard block everywhere | Allow with a flag in India; hard block for US / UK / EU addresses | P2 |
| A6 | Overseas job posts at launch | Allow with RA number or verified direct employer · same-country only until the Overseas Mobility Bill passes | Same-country only at launch (removes the riskiest legal exposure) | P2 |
| A7 | Referral reward | None · free Premium week for referrer · for both | None at launch; revisit at 90 days | v1.1 |
| A8 | Retention numbers to publish | Inactive accounts 24 months; chats 24 months after last message; expired listings 12 months; logs 180 days; payment records 8 years | Adopt these defaults | P3 |
| A9 | Refund stance | No refund for current period except platform failure; Spotlight refund if never displayed | Adopt; optionally add "7-day no-questions on Premium if fewer than 2 unlocks used" | P4 |

### B. Legal and company

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| B1 | Named Grievance Officer at launch | Founder · part-time compliance person | Founder (name and address go public) | P5 |
| B2 | Backup person for the 3-hour legal lane | Family member or friend with a signed one-tap link · none | Appoint one | P5 |
| B3 | Age policy | 18+ attestation only · capture date of birth | Attestation only | P2 |
| B4 | EU/UK at launch | Serve (appoint Art. 27 representatives, PostHog EU) · India-first with a "not available" notice | India-first soft launch; revisit when EU/UK traffic is real | P5 |
| B5 | GST for foreign paying customers | IGST for everyone · LUT for zero-rated export | Ask the CA; IGST is simpler at launch | P4 |
| B6 | Currencies at launch | INR only · INR + USD | INR only until Razorpay international is activated | P4 |
| B7 | Invoices | Razorpay-generated GST invoices · our own numbered PDFs | Razorpay-generated if GSTIN is set; own PDFs as fallback | P4 |
| B9 | Admin MFA with an authenticator app | Yes · no | Yes (required by the security checklist) | P5 |

### C. Analytics and privacy

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| C1 | Consent banner style | One opt-in banner for everyone · region-based (opt-in EU/UK, opt-out US honouring GPC, notice elsewhere) | Region-based | P3 |
| C2 | Session replay | On (sampled 20%, masked, after consent) · off | On, sampled and masked, after consent only | P3 |
| C3 | Who else gets alerts and the weekly KPI email | Founder only · plus a collaborator (second Sentry seat is paid) | Founder only at launch | P5 |

### D. Infrastructure and budget

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| D1 | Supabase region | Mumbai (ap-south-1) · Singapore | Mumbai — DPDP simplicity and Indian latency. Cannot be changed later. | P2 |
| D2 | Vercel Pro (USD 20) + Supabase Pro (USD 25) upgrade date | Founder sets | The week Razorpay switches to live mode | P4 |
| D3 | Monthly budget of about USD 45 from monetisation day | Yes · no | Yes (Hobby forbids commercial use; Free keeps no backups) | P4 |

### E. Design tools and libraries

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| E1 | Skiper UI Premium (USD 129 one-time) | Buy (Apple-style nav, feature block, Dynamic Island, sign-in without attribution) · free tier with a footer credit | Buy | Stage 2 |
| E2 | Aceternity Pro (USD 199) | Buy · skip and use about 12 free MIT components restyled | Skip | Stage 2 |
| E3 | Spline seat (about USD 15–25/month, temporary) | Take one month to model 3–4 hero objects and export to R3F or video · skip | Skip unless the R3F objects need help; never embed the runtime | Stage 3 |
| E4 | Banned-effects list as a written rule | Approve · edit | Approve | Stage 2 |
| E5 | Mobbin (about USD 20–30/month) for one design month | Subscribe · rely on free galleries and live sites | Subscribe for one month during P2–P3 design | P2 |
| E6 | Performance rule | No WebGL or canvas backgrounds outside heroes; heroes stay video loops; 3D objects lazy behind them | Approve | Stage 3 |
| E7 | Non-text contrast (WCAG 1.4.11, 3:1): the Stay coral on cream is 2.9:1, so coral-only icons, outlines and focus rings on the cream ground are borderline. | Use `--hs-accent-ink` for outlines/rings in Stay · add a 1 px ink boundary to coral-only controls · accept for decorative pieces | Decide while building P1 forms and the header (rings + outlines use accent-ink in Stay) | P1 |

### F. Asset generation

F1 (buy the one-month generation plan) is closed — see the 5 Sep rows in Part 1; the plan is active and about 270 of its 563 credits are still unspent.

| # | Question | Options | Recommendation | Needed by |
|---|---|---|---|---|
| F2 | Duplicate-setting moves | S03 to Kuala Lumpur; BUY-B1 to Dar es Salaam; J09 to Kigali; S07 to Accra; several photo-set swaps | Approve | Batch 1 |
| F3 | Restore order for cut shots if reserve remains | ST-SP2 → BUY-B9 → S08 / S09 | Approve | Batch 5 |
| F4 | Mobile hero | 9:16 hero videos (cut) · chooser loops S01–S03 plus the 9:16 poster still on phones | Chooser loops + still (already in the plan) | Batch 3 |
| 2026-09-08 | Email sender until the domain exists: Resend has no verified domain and cannot send from a gmail address, so EMAIL_FROM is Resend's test sender (HabitatSpot <onboarding@resend.dev>) on every environment. It delivers only to the Resend account owner's inbox; live acknowledgements to complainants start the day habitatspot.com is bought and verified in Resend. Grievance Officer: Kaif (founder); backup still to be named. Pilot city: Hyderabad, India, on a site open worldwide from day one. |
| 2026-09-08 | Email sender until the domain exists: Resend has no verified domain and cannot send from a gmail address, so `EMAIL_FROM` is Resend's test sender `HabitatSpot <onboarding@resend.dev>` on every environment. It delivers only to the Resend account owner's inbox; live acknowledgements to complainants start the day `habitatspot.com` is bought and verified in Resend. Grievance Officer: Kaif (founder); backup still to be named. Pilot city: Hyderabad, India, on a site open worldwide from day one. |
| 2026-09-09 | Off-site work (HS-098) has a written date, not a stage: everything in `docs/launch-checklist.md` happens on **Day 0 — the first day `habitatspot.com` answers with any page at all**, not on launch day. A domain's history starts when a search engine first verifies it, so every week between the two is a week nobody gets back. Nothing is verified against `habitatspot.vercel.app`: verifying a temporary address builds a history for an address we throw away, and puts two copies of the site in front of one search engine. |
| 2026-09-09 | Search Console is verified by a **DNS `TXT` record**, never the HTML file or the meta tag: the record covers the whole domain and survives a rebuild, a file does not. Bing is then **imported** from Search Console rather than verified again. Yandex is verified once by the same record, the sitemap submitted, and then left alone — no weekly check. |
| 2026-09-09 | **No Google Business Profile.** A profile is a listing for a place a customer can travel to, and there is no office anybody can visit; a profile against a home address breaks Google's rules for the listing and the ordinary outcome is a suspension that also affects the account. Revisit only if there is ever a real, staffed address open at stated hours. Apple's business register is used instead, as a **brand** entry with no place card and no address. |
| 2026-09-09 | The four profiles are **LinkedIn company page, X, Instagram, YouTube**, created the same day, with a byte-identical name (`HabitatSpot`), logo (`public/icons/icon-512.png`) and one-line description: "A zero-brokerage marketplace for stays, property and jobs — deal direct with owners, sellers and employers." That sentence is shorter than the brand sentence on purpose — a profile bio is capped at about 150 characters — and it is agreed once and never varied. Their addresses go into `SAME_AS` in `src/lib/schema/organization.ts`, which is empty until the profiles genuinely exist. |
| 2026-09-09 | The instant-index key is served by a **route** at `/indexnow-key.txt` reading `INDEXNOW_KEY` at request time, not a file in `public/`. Two reasons: the key can then be rotated in the hosting dashboard without a code change, and the file answers on every host the site answers on. The usual arrangement names the file after the key itself, so every ping must send `keyLocation: ${SITE_URL}/indexnow-key.txt` — that line is HS-052's to write, and without it every ping is refused. A missing or malformed key answers 404 rather than serving a blank file, because a blank file would tell the service our proof is an empty string. |
| 2026-09-09 | A `WebPage` builder is added to `src/lib/schema` (`webpage.ts`) and the Part 6.1 table comment in `src/lib/schema/index.ts` now lists it. The sitemap rows for `/trust`, `/trust/grievance` and `/legal/{doc}` ask for it. It is not a rich result and never will be: it is the sentence tying one page to the site and the company by identifier, for a machine that reads one page of ours in isolation. It carries a breadcrumb trail only when the reader can see that trail on the page. |
| 2026-09-09 | The hosting platform's "block AI bots" switch must be **off** and is confirmed by hand, with a screenshot, at Day 0 and after every change to the hosting plan or firewall settings. It sits above the site and overrides `robots.txt` silently — the site keeps serving a file that says "please read us" while the platform refuses the connection first. No gate script can see it. |
| 2026-09-09 | The jobs-box eligibility and indexed-against-submitted check is **weekly, every Monday, owned by Kaif**, about fifteen minutes, and it never ends: Search Console's job-postings report, one live job page through the rich-results test, the indexed-against-submitted count written into a running note, the manual-actions box, and the jobs sitemap. One junk job posting can remove the whole site — not the posting, the site — from the jobs results, with no message sent to anybody. |
| 2026-09-09 | Stage S1 gate (20 %): the whole gate line green — typecheck, eslint, build, secrets, exports, media, colours, style, unit (772), e2e (three browser projects plus a quiet speed-phone run that starts after the others so timings are not skewed), audit, shots. Two browser tests were hardened against a busy machine (wait for the network to settle before interacting); no test was weakened. The hero first frame is fetched at high priority so it, not the film, is the largest paint. Speed debt (front door 2.8 s, Stay and Buy homes about 5.6 s, script 600–700 KB) is written in the test register with owners and becomes the first S2 work item. |
| 2026-09-09 | The pipeline on GitHub runs the same gate line as a laptop but holds **no database key and no bot-check secret**, on purpose. Browser flows that would write a ticket (report, grievance, contact) run only when `E2E_DATABASE_WRITES` is set, which the gate script sets by itself when both keys are present locally; every other browser test runs everywhere. The **ticket tracker's read is public by design**: it goes through the `ticket_public_status` function from migration 003 with the anonymous key, never the service key, so the tracker page works on any deployment and the pipeline can read it too. Speed readings are the **better of two cold loads** — the browser cache is emptied before each — so one busy moment on a shared machine cannot fail the stage, and a repeat visit (everything already on the phone) is never mistaken for a first one. |
| 2026-09-09 | **The front door is one stage, not a strip of three films.** The three hero films no longer sit edge to edge with feathered seams (they blended into one muddy band, and a hovered panel grew over its neighbours' labels). The page now opens on its own ground: wordmark and Spot in the top row, the headline and one paragraph, then three equal framed door cards. Exactly one film plays at a time (the door under the pointer or keyboard, otherwise Buy; the most-visible door on a touch screen; none under reduced motion) and the handover is a crossfade over the identical poster still. Resting on a door tints the stage toward that mode's ground — the site's own idea that the light does the dividing — without touching the site mode. Arrival is a line-by-line mask reveal, then the lead, then the cards, all from the motion tokens. The plain rows underneath stay for keyboards, screen readers and crawlers, as a quiet hairline strip. |
| 2026-09-09 | **Spot is drawn small beside the wordmark** (60 px on the front door, down from 112 px), at the founder's request. |
| 2026-09-09 | **The Stay hero is the story film alone.** The curtain loop that cross-faded in at forty per cent after the story ended is removed at the founder's request; the story plays once and holds its last frame. The two curtain-loop media folders now serve only the gallery demo. |
| 2026-09-09 | **Nothing on a page is pinned or scrubbed by the scroll bar.** The Stay duration object and the Jobs phone were the two exceptions and both now play their story once, on a clock, when they first come into view (the object had been left half-formed whenever a reader stopped mid-section on a laptop; the phone had held a whole screen still for two screens of scrolling). The design-system table that listed the pinned phone as an accepted use is superseded by this row. |
| 2026-09-09 | **Phones get compact shapes, not fewer sections.** The footer's link columns stand two abreast from 400 px; the how-it-works drawing is a 72 px-tile reading list on phones and the three-tile row from 640 px; category tiles are a horizontal snap rail on phones and the grid above; photographs beside text are 4:3 on phones and 3:4 beside the words on laptops; the neighbourhood map illustration is 16:9 at every width; the plot slabs shrink to the row rather than spilling off it. The Stay home on a 390 px phone drops from about 13,000 px to about 9,000 px with every word kept. |
| 2026-09-10 | **The front door's entrance is held with a transform, never with opacity.** Before the script runs, the stylesheet holds the arriving doors 24 px low (under a boot-script mark, and never for a reduced-motion visitor); they are never held at opacity zero, because a picture at opacity zero is a picture the browser has not painted, and on a throttled phone that pushed the page's largest paint from about 2.5 s to 4.7 s. Held low instead, the posters paint on the first frame and rise into place: the largest paint on the throttled phone is now about 1.4 s, inside the 2.5 s budget, and the front door's paint line was deleted from the speed register (its script line is still owed). |
