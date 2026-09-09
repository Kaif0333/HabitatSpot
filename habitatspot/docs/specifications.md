# HabitatSpot — Specifications

Last updated: 2026-08-29 · Version 1.0 · This is the "how it works" reference. Precise, but written for a non-technical reader. Each section can be read alone.

---

## 1. Sitemap summary

The mode lives in the web address. Returning visitors go straight to their last mode (cookie). First-time visitors see the three-panel chooser at `/`.

| Group | Path | Page | What it does |
|---|---|---|---|
| Entry | `/` | Mode chooser | Three-panel hero (warm / earth / electric). One tap opens a mode and remembers it. |
| Entry | `/stay` `/buy` `/jobs` | Mode homes | Each mode's own landing page: hero loop, story sections, search. Nothing from other modes appears. |
| Entry | header | Global settings | Country, currency, units, language. Saved on the account. |
| Stay | `/stay/search` | Results | List + map. Filters: budget, daily vs monthly, occupancy, furnished, gender preference for PGs, food, move-in date, distance to a landmark. Spotlight rail on top. |
| Stay | `/stay/{country}/{city}/{area}` | Area pages | Auto-created at 5+ live listings. Live counts, typical rents, landmarks. |
| Stay | `/stay/near/{landmark}` | Near-landmark pages | "Rooms near {university / tech park / hospital}". Landmarks are a curated table. |
| Stay | `/stay/categories/{type}` | Category pages | single-room · pg-shared · flat · house · villa · short-stay |
| Stay | `/stay/listing/{slug}-{id}` | Listing detail | Gallery, all-in first-month cost, availability stamp, room types, approximate pin, badge, Message owner, Save, Share, Report. |
| Stay | `/stay/post` | Post a stay | Wizard: Shape → Details & cost → Photos → Availability → Preview → Publish. Draft auto-saves. |
| Stay | `/stay/guides` · `/stay/spotlight` | Guides · Spotlight | Real guides; how featured slots work in Stay. |
| Buy | `/buy/search` | Results | List + map with polygons. Filters: plot area, total price, price per unit, land classification, declared documents, "Direct Owner Only" (ON by default). |
| Buy | `/buy/{country}/{city}/{area}` · `/buy/categories/{type}` | Area · Category pages | residential-plot · agricultural-land · commercial-plot · house · flat · farmhouse |
| Buy | `/buy/listing/{slug}-{id}` | Listing detail | Polygon on satellite ("indicative boundary, not a survey"), computed vs declared area, price per unit, declared-documents checklist, Message seller. |
| Buy | `/buy/post` | Post a property | Type → Draw the plot → Area, price, classification → Documents checklist → Photos → Preview → Publish. |
| Buy | `/buy/guides` · `/buy/spotlight` | Guides · Spotlight | Documents to check by country/state; Spotlight runs on a 4-week cycle. |
| Jobs | `/jobs/search` | Results | Filters: job type, work mode, pay range, category, distance, posted date, "replies to applicants". Spotlight rail on top. |
| Jobs | `/jobs/{country}/{city}` · `/jobs/categories/{type}` | City · Category pages | tech-office · retail · delivery · hospitality · telecalling-bpo · skilled-trades · warehouse-labour · internships · remote |
| Jobs | `/jobs/job/{slug}-{id}` | Job detail | Full description without login (JobPosting schema), pay, hours, location, employer trust level, replies %, Apply, Save, Share, Report. |
| Jobs | `/jobs/company/{slug}` | Employer page | Open jobs, trust ladder, "Hired here" count. No contact details. |
| Jobs | `/jobs/post` | Post a job | Employer profile once, then Role → Pay, hours, mode → Location → Description (word checks) → Preview → Publish. 30-day expiry. |
| Jobs | `/jobs/guides` · `/jobs/spotlight` | Guides · Spotlight | "Never pay to get a job"; weekly featured slots. |
| Account | `/signup` `/login` | Sign up · Log in | Google first; email + password with one-time code; 18+ tick; passkey offered later. |
| Account | `/verify-email` `/forgot-password` `/reset-password` | Email flows | Code at signup; reset by link. |
| Account | `/me` `/me/saved` `/me/inquiries` `/me/applications` `/me/settings` | Profile and lists | Seeker and Candidate tabs; saved items and searches; enquiries; applications; devices, privacy centre, Reduce effects, delete account. |
| Account | `/notifications` | Notifications | In-app inbox. |
| Chat | `/chat` · `/chat/{conversation}` | Inbox · Conversation | All modes; listing or job pinned; safety line; hidden-contact chips; inline paywall on "Unhide contact". |
| Dashboard | `/dashboard` and sub-pages | Owner and employer dashboard | Overview, listings & jobs, edit/availability, leads & applicants, Spotlight, Premium, analytics (Premium), employer profile. |
| Trust | `/trust` `/trust/report` `/trust/grievance` `/trust/grievance/{ticket}` `/trust/takedown` `/trust/appeal/{id}` | Trust & Safety Centre | Badges explained, report, grievance desk, public ticket tracker, legal orders intake, appeals. |
| Info | `/pricing` `/how-it-works` `/help` `/about` `/contact` | Pricing, help, company | Tax-inclusive prices; tabs per mode; FAQ; contact form creates a ticket. |
| Info | `/legal/terms` `/legal/privacy` `/legal/community-rules` `/legal/cookies` `/legal/refunds` | Legal | See section 13. |
| Machine | `/sitemap.xml` `/sitemap-{mode}.xml` `/robots.txt` `/manifest.webmanifest` | Machine files | One sitemap per mode; PWA manifest (in place: built by `src/app/manifest.ts` and served at `/manifest.webmanifest`, icons in `public/icons`, iOS splash images in `public/splash`, regenerated by `scripts/export-icons.mjs` — see `docs/icon-export.md`). |
| Admin | `/admin` and sub-pages | Admin console | Overview, auto-held queue, reports, trust scores, Spotlight, subscriptions, users, config, audit log. |

---

## 2. Data entities and key relationships

Written in prose. Table names are indicative; money is always stored in whole paise or cents with a currency code, never decimals.

**Profile.** One per account. Holds name, about, city, country, currency, units, language, role hints (seeker, owner, employer), trust level (L0–L3), consent version, attribution, last activity. Phone numbers are never on the profile row; they live in a contacts table (below).

**Seeker profile and Candidate profile.** Two optional tabs on the same account. The candidate profile is structured fields only (skills, experience bands, availability, location preferences). No resume file.

**Employer profile.** Created once before the first job post: business name, optional business number, optional company email (verified by domain), trust-ladder steps, "Hired here" count.

**Listing.** One table for all modes with a `mode` column and a `shape`:
- Stay shapes: single unit; PG building with **Room Types** (each with price, count available, gender); short stay.
- Buy shape: land parcel or built property, with a **polygon** (indicative boundary), declared area, computed area, classification, declared-documents checklist, optional RERA number.
- Jobs shape: role, category, pay range, hours, work mode, location, description, 30-day expiry.
Every listing has status (draft, live, under review, hidden, expired, rented/sold/filled), a coarse public location (rounded to about 200 m) and a precise private location, photos, timestamps, owner id. The server sets owner id, status, featured and currency; the client never does.

**Listing Contact.** A separate table keyed by listing id with the owner's phone and email. Only the owner can read it. Public listing pages never join it.

**Photo.** Belongs to a listing. Stored on Cloudflare R2 under `{user}/{listing}/{uuid}`. Holds three generated sizes, a perceptual hash (for duplicate and scam detection) and an "AI-generated" flag.

**Availability.** Stay only. Daily or monthly mode, blocked dates, room-type counts, "confirmed available on" timestamp.

**Conversation.** Two participants and one listing or job. Blocked flag, last message time, unlock state.

**Message.** Belongs to a conversation. The stored body is already masked. **Message Secret** holds the redacted spans (the real digits) and has no read policy at all; only the unlock function can read it.

**Contact Unlock.** Records that a paying participant unlocked a conversation, when, and under which subscription. Once unlocked, stays unlocked even if the subscription ends.

**Application.** Jobs only. Candidate, job, status (sent, viewed, replied, shortlisted, hired, closed), linked conversation.

**Saved Item and Saved Search.** Per account, across modes, with alert channels.

**Subscription.** Razorpay subscription id, plan, status, current period, amount. Only the webhook path can change status. **Purchase** records each payment (Premium or Spotlight) with GST and invoice number. **Refund** records refunds.

**Spotlight Slot.** Mode, micro-market, cycle start, slot number (1–3), listing, price, source (flat or auction). **Bid.** Slot, bidder, amount, time, status.

**Micro-market and Landmark.** Curated tables edited in admin: named polygons (micro-markets) and named points (universities, tech parks, hospitals).

**Report, Ticket, Takedown Log, Appeal.** A report creates a ticket. Tickets carry SLA timestamps, category, auto-outcome, and a public tracker id. Takedown Log is a tamper-evident chain of legal actions.

**Notification.** In-app inbox rows with type and read state. **Push Subscription.** Up to 5 devices per account.

**Consent.** Version, choices, timestamp, IP. **Rate Limit.** Token buckets keyed by user or IP. **Webhook Event.** Unique Razorpay event ids. **Audit Log.** Every automated and manual action.

Key relationships in one breath: a Profile owns Listings; a Listing has Photos, one Listing Contact, and (Stay) Room Types and Availability; a Conversation joins two Profiles and one Listing; Messages hang off Conversations and hide their secrets in Message Secrets; Contact Unlocks join a Conversation to a Subscription; Spotlight Slots join a Micro-market to a Listing and receive Bids; Reports create Tickets that may create Takedown Log entries and Appeals.

---

## 3. Auth and sessions

| Rule | Detail |
|---|---|
| Sign-in methods | "Continue with Google" first. Email + password second. |
| Signup code | One-time 8-digit email code, 10-minute expiry, single use, 5 attempts then invalidated. Sent via Resend (Supabase's own sender is too slow). Turnstile (bot check) before the send. 3 codes per email per hour, 10 per IP per hour. |
| Never | No phone OTP, no SMS, no re-verification on later logins. |
| Password policy | Minimum 12 characters, letters and digits. Known-leaked passwords rejected using the HaveIBeenPwned range check (free, k-anonymity). |
| One account | Switching modes never asks again. |
| New device | Asks once for Google or email + password. Passkey (fingerprint) offered after first login. |
| Sessions | 1-hour access token, rotating single-use refresh tokens. Idle sign-out after 30 days. "Sign out everywhere" available. Devices list with remote sign-out. |
| When login is required | To message, apply, post, save, or use the dashboard. Never to search or read a listing or job. |
| Admin | Role comes from a server-side token claim, never a client flag. Authenticator-app MFA required. |
| Age | 18+ attestation stored with consent. |

---

## 4. Contact-masking invariant

This is the revenue model and a privacy promise. It is enforced in the database, not the screen.

1. Contact details are never stored on a listing, profile or message row that anyone but the owner can read.
2. Every message is passed through the redactor **before** it is stored. The stored body contains locked chips, not digits. The real spans go to Message Secret, which has no read policy.
3. The only way to read a secret is the `unlock_contact(conversation)` function. It checks: caller is a participant; caller has an active Premium (read from the subscriptions table, which only the payment webhook can write); rate limit (200 unlocks/day). It records the unlock and returns the values.
4. Unlocking is done by the paying side (owner or employer). Once a conversation is unlocked, contact details in it are visible to both participants. (Assumption to confirm with the founder; see decisions.md.)
5. Public listing JSON and HTML never include contact fields. Owner names are truncated on public pages.
6. Automated tests run in CI and fail the build if: a non-unlocked participant can read any 7+ digit sequence or an "@" pattern from a seeded phone or email; Message Secret is readable by anyone; unlock succeeds without a subscription; any public table has RLS off; realtime channels accept a non-participant.

The masked chip in the UI is a frosted-glass control: five raised blank bars, never real glyphs, so nothing can leak by rendering.

---

## 5. Chat rules and redaction patterns

| Rule | Detail |
|---|---|
| Format | Text only at launch. Max 2,000 characters. Zero-width and look-alike characters stripped. Digits normalised (Hindi and Arabic-Indic numerals, superscripts). |
| Pinned card | The listing or job is pinned on top. Safety line: "Never pay before visiting" (Stay, Buy) or "Never pay to get a job" (Jobs). |
| Who can start | Seekers and candidates start conversations. New accounts: 5 new conversations per day, 20 messages per hour. Turnstile on the first message in a conversation. |
| Delivery | Private per-conversation realtime channel; the server broadcasts the already-masked message, so no client ever receives raw text. Edits create new rows; no in-place updates. |
| Block and report | Either side can block (conversation frozen) or report (creates a ticket). |
| Evasion | 3+ masked messages from one user in a conversation: soft warning, then a daily message cap. |
| Retention | 24 months after the last message (founder to confirm). |

Redaction patterns (replaced with a locked chip):
- Phone numbers: 7–15 digits with spaces, dots, dashes or brackets; "+country" prefixes; the letter O used as zero; spelled-out digits in English and Hindi ("nine eight", "nau aath"); digits split across lines.
- Emails, including "at" / "dot" obfuscation.
- UPI IDs: `name@upi`, `@ybl`, `@okaxis`, `@oksbi`, `@paytm`, `@ibl`, `@axl`, `@apl` and similar.
- Social handles and off-site invitations: `@name`, "insta", "ig:", "telegram", "t.me", "wa.me", "snap".
- URLs.

---

## 6. Spotlight mechanics per mode

| | Stay | Buy | Jobs |
|---|---|---|---|
| Unit | Micro-market (named area) | Micro-market | City/area × category |
| Cycle | Weekly | 4 weeks (land sells slowly) | Weekly |
| Slots | 3 (#1 raised on the podium) | 3 | 3 |
| Launch pricing | Flat price per city | Flat price per city | Flat price per city |
| Bidding | Switches on at 3+ competitors | Same | Same |
| One per owner | Yes, per micro-market per cycle | Yes | Yes |

Bidding (when on): open-ascending with proxy bids and a soft close, a reserve price, pay-on-win, and an automatic cascade to the next bidder if the winner does not pay. Bidders must be Premium or trust level L1+. Live standings, countdown and results appear on `/dashboard/spotlight`; the countdown is tied to the real close.

Presentation rules: a separate "Featured · Paid placement" rail above organic results, never mixed into "sorted by relevance" without the label. Removing a paid Spotlight listing is one of only two actions that reach a human.

Refund rule: automatic refund if a slot never displayed (zero Spotlight views in 48 hours).

---

## 7. Notification ladder

| Step | Channel | When |
|---|---|---|
| 1 | In-app inbox (`/notifications`) and badge | Always, immediately |
| 2 | Web push | If the user allowed it (Android in browser; iPhone after Add to Home Screen). Max 5 devices. |
| 3 | Email | If a message stays unread for 10 minutes |
| 4 | Daily digest | At most one email per day summarising the rest |

Events: new message, new applicant, application status change, Spotlight result (won, outbid, closed), listing expiring in 3 days, listing expired, report outcome and appeal, ticket updates, Premium renewal and payment failure, community-rules reminder once a year. Every email has an unsubscribe link. Transactional emails use the per-mode 600×200 header.

---

## 8. Performance budgets

| Budget | Value |
|---|---|
| Core Web Vitals (p75) | LCP under 2.5 s · INP under 200 ms · CLS under 0.1 on hero and results routes |
| First-load JavaScript, results route | Under 250 KB gzipped, checked in CI with the bundle analyser |
| Hero video | One `<video>` element, poster = first frame, AV1 with H.264 fallback, 8–15 s, under 1.5 MB (aim 1 MB). 1080p desktop heroes; 720p for tiles and b-roll; 640×360 on mobile. Loop seam blended in ffmpeg (12 frames); no double-video trick. Prepared by `scripts/video_prep.py` (writes desktop/mobile H.264 + AV1, poster.webp and manifest.json into `public/media/<mode>/<name>/`, fails over 1.5 MB) and played by `src/components/media/LoopVideo.tsx` (poster first, plays only on screen, never plays under reduced motion). |
| Video governor | At most 2 videos playing at once per page; others paused off-screen. |
| WebGL and canvas | None as page backgrounds outside hero routes. 3D objects (Spot, deed card, podium) load lazily behind the video. Device pixel ratio capped at 2 (1.5 for shaders). |
| Images | WebP/AVIF, three sizes, lazy below the fold, fixed aspect boxes so nothing jumps. Photos max 10 MB in, re-encoded on the server. |
| Fonts | Self-hosted via next/font. No Google Fonts requests. |
| Motion | Motion (the npm package) for component micro-interactions; GSAP only for scroll-linked choreography. Never both on one element. |
| Data | Keyset pagination, 40 items per page, statement timeout 2 s on search. |

---

## 9. Accessibility

- WCAG 2.2 AA target. Checked with axe in CI and a manual screen-reader pass per stage gate.
- **Reduced motion:** every visual has a static or simpler version. Glass toggle jumps instead of springing; hero shows the poster still; scenes render final layout; no float, no shimmer (slow opacity pulse instead). Also exposed as "Reduce effects" in settings.
- **Glass controls:** text on glass must keep 4.5:1 contrast; browsers without backdrop-filter get a solid 92% neutral pill.
- **Mode toggle:** a radio group with arrow-key navigation, visible focus ring, and the mode announced on change.
- **Chat:** live region for new messages; masked chips announce "contact hidden".
- **Forms and wizards:** labels, inline errors, draft auto-save, no time limits.
- **Targets:** at least 44×44 px. Bottom bar respects safe areas on phones.
- **Images:** all real photos have alt text from the listing; decorative visuals are hidden from assistive tech. No text baked into images.
- **Colour:** mode accents are never the only signal; labels and icons accompany colour.
- **Text on the accent colour:** anything written on a solid accent fill (a coral, green or blue button or chip) uses one token per mode, `--hs-on-accent` (`text-hs-on-accent`): dark charcoal in Stay, white in Buy and Jobs, the same in dark theme, with no exceptions for small or bold text. When such a fill is hovered it lifts or brightens slightly (a small rise, a shadow, or a touch more brightness); it never gets darker.
- Right-to-left and other languages come after launch, but layouts use logical CSS properties from the start.

---

## 10. SEO rules

| Rule | Detail |
|---|---|
| Mode in URL | `/stay`, `/buy`, `/jobs` and their sub-paths. Each mode is its own crawlable site section. |
| Sitemaps | A sitemap index at `/sitemap.xml` with children `/sitemap-stay.xml`, `/sitemap-buy.xml`, `/sitemap-jobs.xml`, `/sitemap-locations.xml`, `/sitemap-static.xml`; each paginated at 50,000 URLs with `lastmod` from the update time. Only public, live listings. Expired listings return 410. Submitted in Google Search Console. |
| robots.txt | Allow `/stay`, `/buy`, `/jobs` and detail pages. Disallow `/api`, `/chat`, `/me`, `/dashboard`, `/admin`. AI-crawler policy decided 2 Sep 2026: allow all reputable AI crawlers, training bots included (see docs/seo-plan.md section f). |
| Programmatic pages | Area, near-landmark, city and category pages exist only at 5+ live listings, with real counts and typical prices. No thin pages. |
| Google for Jobs | JobPosting JSON-LD on each job page only (never on lists): title, description, datePosted, validThrough, hiringOrganization, jobLocation or TELECOMMUTE with applicant location, baseSalary when given, employmentType, directApply, identifier. On publish and expiry the server calls the Indexing API (v1.1). Rich Results Test before launch. |
| Other schema | RealEstateListing-style data on Stay and Buy pages; Organization and BreadcrumbList site-wide. |
| Titles and OG | Real text headlines on OG images so translations work; one OG image per mode plus root. |
| Public content | Job and listing details readable without login. Contact never in HTML or JSON. |
| Scrapers | Verified crawlers pass; non-verified bots are challenged; honeypot ids auto-block; per-IP detail-page cap of about 300/hour. |
| Guides | Real long-form guides per mode; the only place ads could ever appear, and not at launch. |

---

## 11. Analytics event taxonomy

One typed catalogue file, snake_case, shared by the browser and the server. Every event carries `mode`, `app_version`, `locale`, `device`, `environment`. Server events (marked S) are sent from Supabase functions after the fact and never depend on consent or a browser.

| Group | Events |
|---|---|
| Navigation | `mode_switch{from,to}` · `search{mode,query_len,geo,radius_km,results_count}` · `filter_applied{mode,filter,value_bucket}` |
| Listings | `listing_view{mode,listing_id,is_spotlight,position,source}` · `listing_saved` · `listing_created{mode,type,photo_count}` · `listing_published` · `listing_expired` (S) |
| Chat | `chat_opened{listing_id,mode}` · `message_sent{thread_id,mode,contact_detected}` · `contact_hidden{thread_id}` (S) · `contact_unhide_click{thread_id,role}` |
| Money | `paywall_shown{trigger,plan,price,currency}` · `checkout_started{plan,price}` · `premium_purchase` (S) · `premium_renewed` (S) · `premium_churned{reason}` (S) · `refund_issued` (S) |
| Spotlight | `spotlight_view{listing_id,slot,mode}` · `spotlight_click` · `spotlight_purchase{slot,price}` (S) · `bid_placed{slot,amount,is_top}` · `bid_outbid` · `bid_won` (S) · `spotlight_week_closed` (S) |
| Jobs | `job_view` · `job_apply{job_id}` · `application_status_changed` (S) |
| Trust | `report_submitted{target_type,reason}` · `moderation_action{rule,action}` (S) · `grievance_opened` / `grievance_closed` (S) |
| Account | `signup_started{method}` · `signup_completed{method}` · `login` · `push_opt_in{granted}` · `email_digest_sent` (S) · `email_digest_clicked` |
| Quality | `web_vital{name,value,rating,route,mode}` |

Never sent anywhere: chat text, phone numbers, emails, exact addresses, candidate profile content, payment ids, raw search text, free-text report reasons. Person properties are limited to role, primary mode, country, plan, signup month and first-touch source.

Funnels built on day one: Seeker (search → listing_view → chat_opened → message_sent), Owner (listing_created → published → chat received → contact_unhide_click → paywall_shown → premium_purchase), Jobs (job_view → job_apply), Spotlight (view → click → chat_opened), Signup by method. Three dashboards: Health, Money, Trust & Safety. A weekly KPI email goes to the founder every Monday 06:00 IST.

---

## 12. Security and RLS summary

| Layer | Rule |
|---|---|
| Database rows | RLS on every public table, deny by default. A test fails the build if any table has it off. |
| Listings | Anyone reads live listings; owners read their own in any state; only owners write; status changes go through a trigger (users cannot set "featured"). |
| Contacts | Separate owner-only table. No policy for anyone else. |
| Messages | Participants only; sender-only insert; masked body; secrets in a no-policy table; unlock via one guarded function. |
| Realtime | Private channel per conversation; participant check at subscribe time; server broadcasts after redaction. |
| Admin | Server-side role claim; MFA; every admin write is an audited function. |
| Uploads | Short-lived signed upload URLs; server-side finalise step sniffs bytes, strips metadata, re-encodes, rejects SVG. Bucket private; public reads through a Cloudflare domain. |
| Secrets | Only the public Supabase URL and anon key reach the browser. A CI check fails on any service key or live payment key outside server files. Vercel secrets marked sensitive, separate for preview and production. |
| Headers | CSP with per-request nonces, HSTS, no-sniff, strict referrer, permissions policy, no framing. Tested with securityheaders.com before launch. |
| CSRF | Route handlers require same-origin; no CORS wildcard. |
| Payments | Webhook signature verified over the raw body, deduplicated by event id, answered in under 5 seconds, processed asynchronously. Entitlements read only from the subscriptions table with a 3-day grace. |
| Validation | Shared schemas at every boundary; unknown keys rejected; database CHECK constraints mirror the limits. |
| Abuse | Postgres token buckets per user and IP; Turnstile on signup, posting, first message, report, password reset; trust-ladder caps; weighted reports; disposable-email blocklist. |
| Backups | Nightly encrypted dumps to a private R2 bucket (30-day lifecycle); weekly restore test; daily keep-alive so the free project never pauses. |
| Pre-launch pass | Security Advisor zero errors, OWASP ZAP baseline, manual "log in as B, try A's URLs" test, webhook without signature, renamed `.html` as `.jpg`. |

---

## 13. Legal pages

| Page | Must contain |
|---|---|
| `/legal/terms` | Intermediary status (advertising medium, no agency, no brokerage, no money between users), the prohibited-content list from IT Rules 3(1)(b), licence to display listings, governing law India, 18+, account termination, RERA and overseas-job disclaimers. |
| `/legal/privacy` | Standalone plain-language notice: itemised data, purpose per item, lawful bases, processors table with regions (Supabase Mumbai, Vercel, Cloudflare, Resend, PostHog EU, Sentry EU, Razorpay), transfers, retention schedule, rights (access, correct, erase, nominate, withdraw), Data Protection Board and GAC contacts, grievance contact. |
| `/legal/cookies` | Every storage key, purpose, duration, how to change; region-based consent explained. |
| `/legal/community-rules` | Per-mode rules: no fees from candidates, no overseas job ads without licence, no discriminatory ads, no AI photos as real photos, contact-sharing rule, scam patterns, enforcement ladder. Reminder emailed yearly. |
| `/legal/refunds` | Cancel anytime; no refund for the current period except platform failure; Spotlight refund if never displayed; 48-hour acknowledgement and 30-day resolution for consumer complaints; company legal name, CIN, address, support email. |
| `/trust/grievance` | Named Grievance Officer with email and address; 24-hour acknowledgement and 15-day resolution (72 hours for impersonation, IP, misinformation categories); GAC appeal within 30 days; legal-notice lane. |
| `/about` · `/contact` | Company details, press, contact routed to tickets. |
| Footer credit | "Some site videos are AI-generated" label for the hero loops. |

All pages are versioned in the repository; changes are emailed to users.
